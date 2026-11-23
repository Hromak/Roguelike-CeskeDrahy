import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/gameState';
import {
  DEFAULT_SETTINGS,
  loadBest,
  loadSettings,
  saveBestIfBetter,
  saveSettings,
} from '../src/core/settings';

function memoryStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

const broken = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('quota');
  },
};

describe('settings persistence', () => {
  it('defaults, round trip and clamping of the volume', () => {
    const s = memoryStore();
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS);
    saveSettings({ familyMode: true, volume: 0.25, adult: true }, s);
    expect(loadSettings(s)).toEqual({ familyMode: true, volume: 0.25, adult: true });
    s.setItem('cd-roguelike-settings', JSON.stringify({ volume: 7, adult: true }));
    expect(loadSettings(s).volume).toBe(1);
  });

  it('someone who is not 18+ always gets Family mode', () => {
    const s = memoryStore();
    saveSettings({ familyMode: false, volume: 0.5, adult: false }, s);
    expect(loadSettings(s).familyMode).toBe(true);
  });

  it('never throws when storage is unavailable or corrupt', () => {
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, broken)).not.toThrow();
    expect(loadBest(broken)).toBeUndefined();
    expect(loadSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    const s = memoryStore();
    s.setItem('cd-roguelike-settings', '{not json');
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps only the best run', () => {
    const s = memoryStore();
    expect(saveBestIfBetter({ score: 500, stationsReached: 3, seed: 1, ending: 'a' }, s)).toBe(
      true,
    );
    expect(saveBestIfBetter({ score: 300, stationsReached: 2, seed: 2, ending: 'b' }, s)).toBe(
      false,
    );
    expect(saveBestIfBetter({ score: 900, stationsReached: 5, seed: 3, ending: 'c' }, s)).toBe(
      true,
    );
    expect(loadBest(s)?.seed).toBe(3);
  });
});

describe('balance sanity', () => {
  it('a conductor who ignores every incident loses to Chaos', () => {
    const g = new GameState({ seed: 4, familyMode: false });
    const idle = { sprint: false, moving: false, player: { x: 0, y: 0 } };
    for (let i = 0; i < 4000 && g.status !== 'lost' && g.status !== 'won'; i++) {
      g.update(0.25, idle);
      if (g.status === 'station') g.depart();
    }
    expect(g.status).toBe('lost');
    expect(g.lossReason).toBe('chaos');
  });

  it('a conductor who resolves each incident quickly survives to Praha', () => {
    const idle = { sprint: false, moving: false, player: { x: 0, y: 0 } };
    for (const seed of [1, 2, 3, 4, 5]) {
      const g = new GameState({ seed, familyMode: false });
      for (let i = 0; i < 6000 && g.status !== 'lost' && g.status !== 'won'; i++) {
        g.update(0.25, idle);
        for (const inc of [...g.incidents]) {
          if (inc.age > 8) {
            g.resolveIncident(inc.uid);
            g.addChaos(-8);
          }
        }
        if (g.status === 'station') g.depart();
      }
      expect(g.status).toBe('won');
    }
  });
});
