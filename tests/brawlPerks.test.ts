import { describe, expect, it } from 'vitest';
import { Brawl, ROUND_TIMEOUT, brawlReward, brawlRounds } from '../src/core/brawl';
import { GameState } from '../src/core/gameState';
import { PERKS, applyPerks, offerPerks, type PerkId } from '../src/core/perks';
import { Rng } from '../src/core/rng';

const mods = (over: Partial<{ brawlStun: number; brawlZone: number }> = {}) => ({
  brawlStun: 1,
  brawlZone: 1,
  ...over,
});
const make = (rounds = 3, stamina = 100, m = mods()) =>
  new Brawl({ rounds, stamina, mods: m }, () => 0.5);

/** Hit the zone on purpose. */
function hit(b: Brawl) {
  b.marker = b.zoneCenter;
  return b.press();
}

describe('aisle brawl', () => {
  it('a press inside the zone is a hit, outside is a miss', () => {
    const b = make();
    expect(hit(b)).toBe('hit');
    b.marker = b.zoneCenter + b.zoneWidth; // well outside
    expect(b.press()).toBe('miss');
    expect(b.results).toEqual(['hit', 'miss']);
  });

  it('is won once enough stun is dealt, otherwise lost after the last round', () => {
    const win = make(3);
    hit(win);
    expect(win.won).toBe(false);
    hit(win);
    expect(win.won).toBe(true);
    expect(win.over).toBe(true);

    const lose = make(3);
    for (let i = 0; i < 3; i++) {
      lose.marker = lose.zoneCenter + lose.zoneWidth;
      lose.press();
    }
    expect(lose.over).toBe(true);
    expect(lose.won).toBe(false);
    expect(lose.press()).toBeUndefined();
  });

  it('a round that times out counts as a miss, so a brawl always ends', () => {
    const b = make(4);
    for (let i = 0; i < 4; i++) b.update(ROUND_TIMEOUT + 0.01);
    expect(b.finished).toBe(true);
    expect(b.hits).toBe(0);
    expect(b.won).toBe(false);
  });

  it('low Stamina shrinks the hit zone, the megaphone widens it', () => {
    expect(make(3, 0).zoneWidth).toBeLessThan(make(3, 100).zoneWidth);
    expect(make(3, 100, mods({ brawlZone: 1.2 })).zoneWidth).toBeGreaterThan(
      make(3, 100).zoneWidth,
    );
  });

  it('pliers (+25 % stun) need fewer hits in a long brawl', () => {
    const hitsToWin = (m: ReturnType<typeof mods>) => {
      const b = make(5, 100, m);
      let n = 0;
      while (!b.won && !b.finished) {
        hit(b);
        n++;
      }
      return n;
    };
    expect(hitsToWin(mods({ brawlStun: 1.25 }))).toBeLessThan(hitsToWin(mods()));
  });

  it('rounds scale with the journey and stay within 3..5; winning pays off, losing costs', () => {
    expect(brawlRounds(0)).toBe(3);
    expect(brawlRounds(4)).toBe(5);
    expect(brawlRounds(99)).toBe(5);
    expect(make(1).rounds).toBe(3);
    expect(make(9).rounds).toBe(5);
    expect(brawlReward(true).chaos).toBeLessThan(0);
    const lose = brawlReward(false);
    expect(lose.chaos).toBeGreaterThan(0);
    expect(lose.sanity).toBeLessThan(0);
  });

  it('marker stays inside [0,1]', () => {
    const b = make();
    for (let i = 0; i < 200; i++) {
      b.update(0.013);
      expect(b.marker).toBeGreaterThanOrEqual(0);
      expect(b.marker).toBeLessThanOrEqual(1);
    }
  });
});

describe('perks', () => {
  it('the four required perks have the specified effects', () => {
    expect(applyPerks(['coffee']).speed).toBeCloseTo(1.3);
    expect(applyPerks(['app']).earlyWarning).toBe(20);
    expect(applyPerks(['pliers']).brawlStun).toBeCloseTo(1.25);
    expect(applyPerks(['charm']).romanceGain).toBeCloseTo(1.25);
  });

  it('there are at least 8 perks with unique ids', () => {
    expect(PERKS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(PERKS.map((p) => p.id)).size).toBe(PERKS.length);
  });

  it('stacks additively and independent of pick order', () => {
    expect(applyPerks(['coffee', 'coffee']).speed).toBeCloseTo(1.6);
    expect(applyPerks(['coffee', 'pliers', 'coffee'])).toEqual(
      applyPerks(['pliers', 'coffee', 'coffee']),
    );
    expect(applyPerks([])).toEqual({
      speed: 1,
      earlyWarning: 0,
      brawlStun: 1,
      romanceGain: 1,
      staminaRegen: 1,
      chaosRate: 1,
      brawlZone: 1,
      sanityLoss: 1,
    });
  });

  it('is capped so that no perk pile breaks the game', () => {
    const many = (id: PerkId) => Array.from({ length: 30 }, () => id);
    expect(applyPerks(many('coffee')).speed).toBeLessThanOrEqual(2.2);
    expect(applyPerks(many('vest')).chaosRate).toBeGreaterThanOrEqual(0.4);
    expect(applyPerks(many('stressball')).sanityLoss).toBeGreaterThanOrEqual(0.25);
  });

  it('offers 3 distinct perks, seeded', () => {
    const a = offerPerks(new Rng(5));
    expect(a).toHaveLength(3);
    expect(new Set(a.map((p) => p.id)).size).toBe(3);
    expect(offerPerks(new Rng(5)).map((p) => p.id)).toEqual(a.map((p) => p.id));
  });

  it('perks change the game: coffee speeds up, app reveals incoming incidents, vest slows Chaos', () => {
    const idle = { sprint: false, moving: false, player: { x: 0, y: 0 } };
    const g = new GameState({ seed: 8, familyMode: false });
    const base = g.speed;
    g.perks.push('coffee');
    expect(g.speed).toBeCloseTo(base * 1.3);

    const plain = new GameState({ seed: 8, familyMode: false });
    plain.update(0.1, idle);
    expect(plain.warnings).toHaveLength(0);
    const app = new GameState({ seed: 8, familyMode: false });
    app.perks.push('app');
    app.update(0.1, idle);
    expect(app.warnings.length).toBeGreaterThan(0);
    for (const w of app.warnings) expect(w.spawnAt - app.segmentTime).toBeLessThanOrEqual(20);

    const run = (perk: boolean) => {
      const s = new GameState({ seed: 12, familyMode: false });
      if (perk) s.perks.push('vest');
      for (let i = 0; i < 160; i++) s.update(0.25, idle);
      return s.chaos;
    };
    expect(run(true)).toBeLessThan(run(false));
  });

  it('thermos speeds up stamina regeneration', () => {
    const idle = { sprint: false, moving: false, player: { x: 0, y: 0 } };
    const a = new GameState({ seed: 3, familyMode: false, incidents: [] });
    const b = new GameState({ seed: 3, familyMode: false, incidents: [] });
    b.perks.push('thermos');
    a.stamina = 0;
    b.stamina = 0;
    a.update(1, idle);
    b.update(1, idle);
    expect(b.stamina).toBeGreaterThan(a.stamina);
  });
});
