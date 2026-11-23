import { describe, expect, it } from 'vitest';
import { DialogueSession } from '../src/core/dialogue';
import { GameState } from '../src/core/gameState';
import { SECRETS } from '../src/content/secrets';
import type { Interactable } from '../src/core/trainGenerator';

const game = (family = false, seed = 1) =>
  new GameState({ seed, familyMode: family, incidents: [] });

describe('dialogue choice effects', () => {
  it('applies Chaos, Sanity and anger of the chosen option', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'connection_1', g, { anger: 20 });
    const out = s.choose(2); // empathetic: chaos -9, sanity -3, anger -15
    expect(g.chaos).toBeCloseTo(1);
    expect(g.sanity).toBeCloseTo(97);
    expect(s.anger).toBe(5);
    expect(out.ended).toBe(true);
    expect(out.brawl).toBe(false);
  });

  it('follows `next` nodes and cannot continue after the end', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'connection_1', g);
    const out = s.choose(0); // official -> follow-up
    expect(out.ended).toBe(false);
    expect(s.node.id).toBe('connection_2');
    s.choose(1);
    expect(s.ended).toBe(true);
    expect(() => s.choose(0)).toThrow();
    expect(s.path).toEqual(['connection_1', 'connection_2']);
  });

  it('an explicit brawl effect triggers the brawl', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'sigma_fans_1', g);
    expect(s.choose(0).brawl).toBe(true);
    expect(s.ended).toBe(true);
  });

  it('anger reaching 100 escalates into a brawl', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'bikes_1', g, { anger: 80 });
    const out = s.choose(0); // official: +30 anger
    expect(s.anger).toBe(100);
    expect(out.brawl).toBe(true);
  });

  it('anger never goes below 0', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'wifi_1', g, { anger: 5 });
    s.choose(2);
    expect(s.anger).toBe(0);
  });

  it('Sanity losses are reduced by the stress ball perk, gains are not', () => {
    const g = game();
    g.perks.push('stressball');
    g.addSanity(-20);
    expect(g.sanity).toBe(85);
    g.addSanity(10);
    expect(g.sanity).toBe(95);
  });

  it('a dialogue effect can end the run', () => {
    const g = game();
    g.sanity = 2;
    const s = new DialogueSession(g.nodes, 'connection_1', g);
    s.choose(2); // -3 sanity
    expect(g.status).toBe('lost');
    expect(g.lossReason).toBe('sanity');
  });

  it('affection and quest effects reach the romance state', () => {
    const g = game();
    const s = new DialogueSession(g.nodes, 'att_q1', g, { npc: 'attendant' });
    const out = s.choose(2); // empathetic solves
    expect(out.solved).toBe(true);
    expect(g.romance.questSteps.attendant).toBe(1);
    expect(g.romance.affection.attendant).toBeGreaterThan(0);
  });
});

describe('NPC conversations in the game state', () => {
  it('quest first, then one chat per station, chats seeded and family-safe', () => {
    const g = game(true);
    expect(g.npcTalk('attendant')?.kind).toBe('quest');
    new DialogueSession(g.nodes, 'att_q1', g, { npc: 'attendant' }).choose(0);
    expect(g.romance.questSteps.attendant).toBe(1);
    const chat = g.npcTalk('attendant');
    expect(chat?.kind).toBe('chat');
    expect(g.nodes.get(chat?.node ?? '')?.mature).toBe(false);
    expect(g.npcTalk('attendant')).toBeUndefined(); // already chatted at this station
    g.segment = 1;
    expect(g.npcTalk('attendant')?.kind).toBe('quest'); // step 2 unlocked
  });
});

describe('secret events', () => {
  const doors = (g: GameState): Interactable[] =>
    g.layout.interactables.filter((i) => i.kind !== 'unit' && i.occupied);

  it('each occupied door yields exactly one event; Family mode gives no mature ones', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const g = game(true, seed);
      for (const d of doors(g)) {
        const node = g.openDoor(d);
        expect(node).toBeDefined();
        expect(SECRETS.find((s) => s.node === node)?.mature).toBe(false);
        expect(g.openDoor(d)).toBeUndefined();
      }
    }
  });

  it('free doors never trigger anything and secrets are counted', () => {
    const g = game(false, 9);
    const free = g.layout.interactables.find((i) => i.kind !== 'unit' && !i.occupied);
    if (free) expect(g.openDoor(free)).toBeUndefined();
    const before = g.stats.secretsFound;
    const d = doors(g)[0];
    if (d) {
      g.openDoor(d);
      expect(g.stats.secretsFound).toBe(before + 1);
    }
  });

  it('random mysteries appear over time and can be investigated', () => {
    const g = new GameState({
      seed: 21,
      familyMode: false,
      incidents: [],
      route: [{ from: 'a', to: 'b', baseSeconds: 1e9, baseDelay: 0 }],
    });
    let found: number | undefined;
    for (let i = 0; i < 20000 && found === undefined; i++) {
      g.update(0.5, { sprint: false, moving: false, player: { x: 0, y: 0 } });
      found = g.mysteries[0]?.uid;
    }
    expect(found).toBeDefined();
    const node = g.investigate(found as number);
    expect(node && g.nodes.has(node)).toBe(true);
    expect(g.investigate(found as number)).toBeUndefined();
  });
});
