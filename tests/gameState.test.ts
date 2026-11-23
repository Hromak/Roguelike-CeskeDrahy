import { describe, expect, it } from 'vitest';
import { GameState, clamp } from '../src/core/gameState';
import type { IncidentDef } from '../src/core/types';

const idle = { sprint: false, moving: false, player: { x: 0, y: 0 } };
const fresh = (seed = 1, family = false) => new GameState({ seed, familyMode: family });

describe('resource clamping', () => {
  it('clamp helper stays within 0..100', () => {
    expect(clamp(-5)).toBe(0);
    expect(clamp(250)).toBe(100);
  });
  it('chaos, sanity and stamina never leave 0..100', () => {
    const s = fresh();
    s.addChaos(1000);
    s.addSanity(-1000);
    s.addStamina(1000);
    expect([s.chaos, s.sanity, s.stamina]).toEqual([100, 0, 100]);
    s.addChaos(-1000);
    s.addSanity(1000);
    s.addStamina(-1000);
    expect([s.chaos, s.sanity, s.stamina]).toEqual([0, 100, 0]);
  });
  it('spendStamina refuses when short and spends nothing', () => {
    const s = fresh();
    s.stamina = 10;
    expect(s.spendStamina(15)).toBe(false);
    expect(s.stamina).toBe(10);
    expect(s.spendStamina(10)).toBe(true);
    expect(s.stamina).toBe(0);
  });
  it('sprinting drains stamina and locks until it recovers', () => {
    const s = fresh();
    for (let i = 0; i < 100; i++)
      s.update(0.1, { sprint: true, moving: true, player: { x: 0, y: 0 } });
    expect(s.stamina).toBeLessThan(25);
    expect(s.canSprint).toBe(false);
  });
});

describe('win / loss', () => {
  it('loses at 100% chaos', () => {
    const s = fresh();
    s.addChaos(100);
    s.evaluate();
    expect(s.status).toBe('lost');
    expect(s.lossReason).toBe('chaos');
  });
  it('loses at 0 sanity', () => {
    const s = fresh();
    s.addSanity(-100);
    s.evaluate();
    expect(s.status).toBe('lost');
    expect(s.lossReason).toBe('sanity');
  });
  it('loss is final: status never changes afterwards', () => {
    const s = fresh();
    s.addChaos(100);
    s.evaluate();
    expect(s.update(1000, idle)).toEqual([]);
    expect(s.status).toBe('lost');
  });
  it('reaches every station, then wins at the last one', () => {
    const s = new GameState({ seed: 3, familyMode: false, incidents: [] });
    const total = s.route.length;
    for (let seg = 0; seg < total; seg++) {
      expect(s.segment).toBe(seg);
      for (let i = 0; i < 2000 && s.status === 'running'; i++) s.update(0.5, idle);
      if (seg < total - 1) {
        expect(s.status).toBe('station');
        s.depart();
        expect(s.status).toBe('running');
      }
    }
    expect(s.status).toBe('won');
  });
  it('delay grows with chaos and extends the segment', () => {
    const s = fresh();
    const d0 = s.delayMin;
    const dur0 = s.segmentDuration;
    s.chaos = 60;
    expect(s.delayMin).toBeGreaterThan(d0);
    expect(s.segmentDuration).toBeGreaterThan(dur0);
  });
});

describe('incidents', () => {
  const only: IncidentDef = {
    id: 't',
    kind: 'passenger',
    mature: false,
    minStation: 0,
    chaosPerSec: 1,
    label: { cs: 'x', en: 'x' },
    announce: { cs: 'x', en: 'x' },
    look: 0,
  };
  it('unresolved incidents raise chaos; resolving removes them', () => {
    const s = new GameState({ seed: 4, familyMode: false, incidents: [only] });
    for (let i = 0; i < 400 && s.incidents.length === 0; i++) s.update(0.25, idle);
    expect(s.incidents.length).toBeGreaterThan(0);
    const before = s.chaos;
    s.update(2, idle);
    expect(s.chaos).toBeGreaterThan(before);
    const uid = (s.incidents[0] as { uid: number }).uid;
    expect(s.resolveIncident(uid)).toBe(true);
    expect(s.resolveIncident(uid)).toBe(false);
  });
  it('family mode never spawns mature incidents', () => {
    const s = fresh(11, true);
    for (let i = 0; i < 2000 && s.status !== 'lost' && s.status !== 'won'; i++) {
      s.update(0.25, idle);
      if (s.status === 'station') s.depart();
      s.chaos = Math.min(s.chaos, 40);
      for (const inc of s.incidents) expect(inc.def.mature).toBe(false);
      for (const sc of s.schedule) expect(sc.def.mature).toBe(false);
    }
  });
  it('is deterministic for a given seed', () => {
    const run = () => {
      const s = fresh(77);
      const ids: string[] = [];
      for (let i = 0; i < 400; i++) {
        for (const e of s.update(0.25, idle))
          if (e.type === 'incident') ids.push(e.incident.def.id);
      }
      return ids;
    };
    expect(run()).toEqual(run());
  });
});
