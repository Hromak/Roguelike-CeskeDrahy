import { NPCS } from '../content/npcs';
import { clamp } from './math';
import type { CarType, NpcId, Style, Text } from './types';

export type Stage = 'stranger' | 'friendly' | 'interested' | 'together';
export const STAGES: Stage[] = ['stranger', 'friendly', 'interested', 'together'];

export interface QuestStep {
  /** First segment index in which this step can be played. */
  unlockSegment: number;
  /** Dialogue node that plays the step. */
  node: string;
  hint: Text;
}

export interface NpcDef {
  id: NpcId;
  name: string;
  role: Text;
  /** Their personal train problem (shown in the interact prompt and on the perk screen). */
  problem: Text;
  /** Car type they stay in. */
  carType: CarType;
  texture: string;
  /** Multiplier on positive affection per response style. */
  preferences: Record<Style, number>;
  chatNodes: string[];
  quest: QuestStep[];
}

export const THRESHOLDS = { friendly: 20, interested: 45, together: 75 } as const;
export const QUEST_LENGTH = 3;
/** Affection lost by the leading NPC when you flirt with somebody else. */
export const JEALOUSY_PENALTY = 10;
/** Gain multiplier for NPCs other than the leader. */
export const RIVAL_FACTOR = 0.5;

export interface RomanceState {
  affection: Record<NpcId, number>;
  questSteps: Record<NpcId, number>;
  /** Segment in which the last quest step / chat with the NPC happened (-1 = never). */
  lastQuestSegment: Record<NpcId, number>;
  lastChatSegment: Record<NpcId, number>;
  /** The NPC who reached "together"; the choice is final. */
  chosen?: NpcId;
}

export function newRomance(): RomanceState {
  const zero = (): Record<NpcId, number> => ({ attendant: 0, commuter: 0, dispatcher: 0 });
  const never = (): Record<NpcId, number> => ({ attendant: -1, commuter: -1, dispatcher: -1 });
  return {
    affection: zero(),
    questSteps: zero(),
    lastQuestSegment: never(),
    lastChatSegment: never(),
  };
}

export function npcDef(id: NpcId): NpcDef {
  const n = NPCS.find((x) => x.id === id);
  if (!n) throw new Error(`Unknown NPC ${id}`);
  return n;
}

/** Stage is capped by quest progress: affection alone cannot make anyone your partner. */
export function stageOf(affection: number, questSteps: number): Stage {
  if (affection >= THRESHOLDS.together && questSteps >= QUEST_LENGTH) return 'together';
  if (affection >= THRESHOLDS.interested && questSteps >= 1) return 'interested';
  if (affection >= THRESHOLDS.friendly) return 'friendly';
  return 'stranger';
}

export function stageFor(r: RomanceState, npc: NpcId): Stage {
  return stageOf(r.affection[npc], r.questSteps[npc]);
}

/** The NPC currently ahead (interested or better); the one who gets jealous. */
export function leader(r: RomanceState): NpcId | undefined {
  let best: NpcId | undefined;
  for (const n of NPCS) {
    if (STAGES.indexOf(stageFor(r, n.id)) < STAGES.indexOf('interested')) continue;
    if (best === undefined || r.affection[n.id] > r.affection[best]) best = n.id;
  }
  return best;
}

/**
 * Change affection. Rules for pursuing several people:
 *  - Once somebody is "together" (chosen), everyone else is capped below "interested".
 *  - While a leader exists (interested+, not yet together), gains for other NPCs are halved and the
 *    leader loses JEALOUSY_PENALTY.
 * Returns the effective change applied to `npc`.
 */
export function addAffection(
  r: RomanceState,
  npc: NpcId,
  amount: number,
  style: Style,
  gainMult = 1,
): number {
  let delta = amount;
  if (amount > 0) {
    delta = amount * npcDef(npc).preferences[style] * gainMult;
    const lead = leader(r);
    if (lead !== undefined && lead !== npc && r.chosen === undefined) {
      delta *= RIVAL_FACTOR;
      r.affection[lead] = clamp(r.affection[lead] - JEALOUSY_PENALTY);
    }
  }
  const before = r.affection[npc];
  let after = clamp(before + delta);
  if (r.chosen !== undefined && r.chosen !== npc) {
    after = Math.min(after, THRESHOLDS.interested - 1);
  }
  r.affection[npc] = after;
  if (r.chosen === undefined && stageFor(r, npc) === 'together') r.chosen = npc;
  return after - before;
}

export function questAvailable(
  r: RomanceState,
  npc: NpcId,
  segment: number,
): QuestStep | undefined {
  const step = r.questSteps[npc];
  if (step >= QUEST_LENGTH) return undefined;
  if (r.lastQuestSegment[npc] === segment) return undefined; // one step per station
  const q = npcDef(npc).quest[step];
  return q && segment >= q.unlockSegment ? q : undefined;
}

/** Mark the current quest step solved: counts as a gift of affection too. */
export function solveQuestStep(r: RomanceState, npc: NpcId, segment: number, gainMult = 1): void {
  if (r.questSteps[npc] >= QUEST_LENGTH) return;
  r.questSteps[npc]++;
  r.lastQuestSegment[npc] = segment;
  addAffection(r, npc, 10, 'empathetic', gainMult);
}

export function canChat(r: RomanceState, npc: NpcId, segment: number): boolean {
  return r.lastChatSegment[npc] !== segment;
}
