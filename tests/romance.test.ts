import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/gameState';
import {
  JEALOUSY_PENALTY,
  THRESHOLDS,
  addAffection,
  canChat,
  leader,
  newRomance,
  questAvailable,
  solveQuestStep,
  stageFor,
  stageOf,
} from '../src/core/romance';

describe('romance stages', () => {
  it('stage thresholds are capped by quest progress', () => {
    expect(stageOf(0, 0)).toBe('stranger');
    expect(stageOf(THRESHOLDS.friendly, 0)).toBe('friendly');
    expect(stageOf(100, 0)).toBe('friendly'); // affection alone is not enough
    expect(stageOf(THRESHOLDS.interested, 1)).toBe('interested');
    expect(stageOf(100, 2)).toBe('interested');
    expect(stageOf(THRESHOLDS.together, 3)).toBe('together');
    expect(stageOf(THRESHOLDS.together - 1, 3)).toBe('interested');
  });

  it('progresses Stranger -> Friendly -> Interested -> Together', () => {
    const r = newRomance();
    expect(stageFor(r, 'attendant')).toBe('stranger');
    addAffection(r, 'attendant', 15, 'empathetic'); // 15 * 1.6 = 24
    expect(stageFor(r, 'attendant')).toBe('friendly');
    solveQuestStep(r, 'attendant', 0); // +16 -> 40, quest 1
    addAffection(r, 'attendant', 10, 'empathetic'); // +16 -> 56
    expect(stageFor(r, 'attendant')).toBe('interested');
    solveQuestStep(r, 'attendant', 1);
    expect(stageFor(r, 'attendant')).toBe('interested');
    expect(r.chosen).toBeUndefined();
    solveQuestStep(r, 'attendant', 3);
    expect(stageFor(r, 'attendant')).toBe('together');
    expect(r.chosen).toBe('attendant');
  });

  it('response style preferences scale gains per NPC', () => {
    const a = newRomance();
    const b = newRomance();
    addAffection(a, 'commuter', 10, 'sarcastic');
    addAffection(b, 'commuter', 10, 'official');
    expect(a.affection.commuter).toBeGreaterThan(b.affection.commuter);
    const c = newRomance();
    addAffection(c, 'dispatcher', 10, 'official');
    expect(c.affection.dispatcher).toBeGreaterThan(10);
  });

  it('negative affection is not scaled and never drops below 0', () => {
    const r = newRomance();
    addAffection(r, 'commuter', 10, 'sarcastic');
    addAffection(r, 'commuter', -500, 'official');
    expect(r.affection.commuter).toBe(0);
  });

  it('affection is clamped to 100', () => {
    const r = newRomance();
    addAffection(r, 'attendant', 500, 'empathetic');
    expect(r.affection.attendant).toBe(100);
  });
});

describe('pursuing several NPCs', () => {
  const interested = () => {
    const r = newRomance();
    addAffection(r, 'attendant', 30, 'empathetic');
    solveQuestStep(r, 'attendant', 0);
    return r;
  };

  it('the first NPC to become interested is the leader', () => {
    const r = interested();
    expect(stageFor(r, 'attendant')).toBe('interested');
    expect(leader(r)).toBe('attendant');
  });

  it('flirting with another NPC halves that gain and makes the leader jealous', () => {
    const r = interested();
    const before = r.affection.attendant;
    const solo = newRomance();
    addAffection(solo, 'dispatcher', 20, 'official');
    addAffection(r, 'dispatcher', 20, 'official');
    expect(r.affection.dispatcher).toBeCloseTo(solo.affection.dispatcher / 2);
    expect(r.affection.attendant).toBe(before - JEALOUSY_PENALTY);
  });

  it('only one NPC can be chosen; the others are capped below Interested', () => {
    const r = interested();
    solveQuestStep(r, 'attendant', 1);
    solveQuestStep(r, 'attendant', 3);
    addAffection(r, 'attendant', 100, 'empathetic');
    expect(r.chosen).toBe('attendant');
    solveQuestStep(r, 'commuter', 0);
    addAffection(r, 'commuter', 500, 'sarcastic');
    expect(r.affection.commuter).toBeLessThan(THRESHOLDS.interested);
    expect(stageFor(r, 'commuter')).toBe('friendly');
    // quests of the others can never make them "together"
    solveQuestStep(r, 'commuter', 1);
    solveQuestStep(r, 'commuter', 3);
    expect(stageFor(r, 'commuter')).not.toBe('together');
    expect(r.chosen).toBe('attendant');
  });

  it('jealousy does not apply once somebody is already together', () => {
    const r = interested();
    solveQuestStep(r, 'attendant', 1);
    solveQuestStep(r, 'attendant', 3);
    addAffection(r, 'attendant', 100, 'empathetic');
    const before = r.affection.attendant;
    addAffection(r, 'dispatcher', 20, 'official');
    expect(r.affection.attendant).toBe(before);
  });
});

describe('quests', () => {
  it('unlock at their station, one step per station, three steps in total', () => {
    const r = newRomance();
    expect(questAvailable(r, 'dispatcher', 0)?.node).toBe('dis_q1');
    solveQuestStep(r, 'dispatcher', 0);
    expect(questAvailable(r, 'dispatcher', 0)).toBeUndefined();
    expect(questAvailable(r, 'dispatcher', 1)?.node).toBe('dis_q2');
    solveQuestStep(r, 'dispatcher', 1);
    expect(questAvailable(r, 'dispatcher', 2)).toBeUndefined(); // third step unlocks later
    expect(questAvailable(r, 'dispatcher', 3)?.node).toBe('dis_q3');
    solveQuestStep(r, 'dispatcher', 3);
    expect(questAvailable(r, 'dispatcher', 4)).toBeUndefined();
    expect(r.questSteps.dispatcher).toBe(3);
  });

  it('chat is allowed once per station', () => {
    const r = newRomance();
    expect(canChat(r, 'commuter', 2)).toBe(true);
    r.lastChatSegment.commuter = 2;
    expect(canChat(r, 'commuter', 2)).toBe(false);
    expect(canChat(r, 'commuter', 3)).toBe(true);
  });
});

describe('true ending', () => {
  it('needs both a won run and a chosen partner; the charm perk speeds romance up', () => {
    const g = new GameState({ seed: 5, familyMode: false, incidents: [] });
    g.romance.chosen = 'dispatcher';
    expect(g.trueEnding).toBe(false); // run still going
    g.status = 'won';
    expect(g.trueEnding).toBe(true);
    g.romance.chosen = undefined;
    expect(g.trueEnding).toBe(false);

    const plain = new GameState({ seed: 5, familyMode: false, incidents: [] });
    const charming = new GameState({ seed: 5, familyMode: false, incidents: [] });
    charming.perks.push('charm');
    plain.addAffection('commuter', 8, 'sarcastic');
    charming.addAffection('commuter', 8, 'sarcastic');
    expect(charming.romance.affection.commuter / plain.romance.affection.commuter).toBeCloseTo(
      1.25,
    );
  });
});
