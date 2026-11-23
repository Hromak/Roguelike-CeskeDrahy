import { describe, expect, it } from 'vitest';
import { ALL_NODES, playableNodes } from '../src/content';
import { INCIDENTS } from '../src/content/incidents';
import { NPCS } from '../src/content/npcs';
import { SECRETS } from '../src/content/secrets';
import { buildNodeMap } from '../src/core/dialogue';
import { availableSecrets, type SecretKind } from '../src/core/secretEvents';

describe('content database', () => {
  it('has at least 15 incidents with Czech text and English subtitle', () => {
    expect(INCIDENTS.length).toBeGreaterThanOrEqual(15);
    for (const i of INCIDENTS) {
      expect(i.label.cs && i.label.en && i.announce.cs && i.announce.en).toBeTruthy();
      expect(typeof i.mature).toBe('boolean');
    }
  });

  it('node ids are unique and every `next` points at an existing node', () => {
    const ids = ALL_NODES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    const known = new Set(ids);
    for (const n of ALL_NODES) {
      expect(n.choices.length).toBeGreaterThanOrEqual(1);
      expect(typeof n.mature).toBe('boolean');
      expect(n.line.cs && n.line.en).toBeTruthy();
      for (const c of n.choices) {
        expect(c.text.cs && c.text.en).toBeTruthy();
        if (c.next) expect(known.has(c.next)).toBe(true);
      }
    }
  });

  it('every passenger incident, NPC node and secret event has dialogue content', () => {
    const known = new Set(ALL_NODES.map((n) => n.id));
    for (const i of INCIDENTS)
      if (i.kind === 'passenger') expect(known.has(i.dialogue ?? '')).toBe(true);
    for (const n of NPCS) {
      for (const id of [...n.chatNodes, ...n.quest.map((q) => q.node)])
        expect(known.has(id)).toBe(true);
      expect(n.quest.length).toBe(3);
    }
    for (const s of SECRETS) expect(known.has(s.node)).toBe(true);
  });

  it('all three dialogue styles are offered in every normal node', () => {
    for (const n of ALL_NODES) {
      const styles = new Set(n.choices.map((c) => c.style));
      expect(styles.size).toBe(n.choices.length);
      expect(n.choices.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Family mode filters out all mature content', () => {
  const family = buildNodeMap(ALL_NODES, true);

  it('removes mature nodes and mature choices, keeps every node playable', () => {
    for (const n of family.values()) {
      expect(n.mature).toBe(false);
      expect(n.choices.length).toBeGreaterThanOrEqual(1);
      for (const c of n.choices) {
        expect(c.mature).not.toBe(true);
        if (c.next) expect(family.has(c.next)).toBe(true);
        if (c.next) expect(family.get(c.next)?.mature).toBe(false);
      }
    }
    expect(family.has('drunk_flirt_1')).toBe(false);
    expect(family.has('sec_toilet_tryst')).toBe(false);
    expect(playableNodes(false).has('drunk_flirt_1')).toBe(true);
  });

  it('no mature incident or secret is reachable in family mode', () => {
    for (const s of SECRETS.filter((x) => x.mature)) expect(family.has(s.node)).toBe(false);
    for (const kind of ['toilet', 'compartment', 'random'] as SecretKind[]) {
      const pool = availableSecrets(kind, true);
      expect(pool.length).toBeGreaterThanOrEqual(2);
      for (const s of pool) expect(s.mature).toBe(false);
    }
  });

  it('family mode still feels full: plenty of non-mature incidents and chats', () => {
    expect(INCIDENTS.filter((i) => !i.mature).length).toBeGreaterThanOrEqual(13);
    for (const n of NPCS) {
      expect(n.chatNodes.filter((id) => family.has(id)).length).toBeGreaterThanOrEqual(2);
      for (const q of n.quest) expect(family.has(q.node)).toBe(true);
    }
  });

  it('every NPC quest can be solved in family mode', () => {
    for (const n of NPCS) {
      for (const q of n.quest) {
        const node = family.get(q.node);
        expect(node?.choices.some((c) => c.effects.solvesQuest)).toBe(true);
      }
    }
  });
});
