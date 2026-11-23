import type { GameState } from './gameState';
import type { Effects, NpcId, Style, Text } from './types';

export interface Choice {
  style: Style;
  text: Text;
  effects: Effects;
  /** Follow-up node id; omitted = the conversation ends. */
  next?: string;
  /** Adult-comedy choice inside an otherwise family-safe node. */
  mature?: boolean;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  line: Text;
  mature: boolean;
  choices: Choice[];
}

export type NodeMap = ReadonlyMap<string, DialogueNode>;

/**
 * Build the playable node map. In Family mode mature nodes and mature choices disappear, and so does
 * every choice that would lead into a removed node.
 */
export function buildNodeMap(
  all: readonly DialogueNode[],
  familyMode: boolean,
): Map<string, DialogueNode> {
  const kept = new Map(all.filter((n) => !(familyMode && n.mature)).map((n) => [n.id, n]));
  const out = new Map<string, DialogueNode>();
  for (const n of kept.values()) {
    const choices = n.choices.filter(
      (c) => !(familyMode && c.mature) && (c.next === undefined || kept.has(c.next)),
    );
    out.set(n.id, { ...n, choices });
  }
  return out;
}

export interface ChoiceOutcome {
  choice: Choice;
  ended: boolean;
  /** The talk escalated into the aisle brawl. */
  brawl: boolean;
  /** An NPC quest step was solved. */
  solved: boolean;
}

export const ANGER_BRAWL = 100;

export class DialogueSession {
  node: DialogueNode;
  anger: number;
  ended = false;
  private readonly visited: string[] = [];

  constructor(
    readonly nodes: NodeMap,
    startId: string,
    readonly game: GameState,
    opts: { anger?: number; npc?: NpcId } = {},
  ) {
    const first = nodes.get(startId);
    if (!first) throw new Error(`Unknown dialogue node ${startId}`);
    this.node = first;
    this.visited.push(startId);
    this.anger = opts.anger ?? 20;
    this.npc = opts.npc;
  }

  readonly npc?: NpcId;

  get path(): readonly string[] {
    return this.visited;
  }

  /** Apply the choice to the game state and move on. */
  choose(index: number): ChoiceOutcome {
    if (this.ended) throw new Error('Dialogue already ended');
    const choice = this.node.choices[index];
    if (!choice) throw new Error(`No choice ${index} in ${this.node.id}`);
    const e = choice.effects;

    this.game.applyEffects(e);
    this.anger = Math.min(100, Math.max(0, this.anger + (e.anger ?? 0)));
    if (e.affection) this.game.addAffection(e.affection.npc, e.affection.amount, choice.style);
    let solved = false;
    if (e.solvesQuest && this.npc) {
      this.game.solveQuest(this.npc);
      solved = true;
    }

    const brawl = !!e.brawl || this.anger >= ANGER_BRAWL;
    const next = choice.next ? this.nodes.get(choice.next) : undefined;
    if (next && !brawl && this.game.status === 'running') {
      this.node = next;
      this.visited.push(next.id);
    } else {
      this.ended = true;
    }
    return { choice, ended: this.ended, brawl, solved };
  }
}
