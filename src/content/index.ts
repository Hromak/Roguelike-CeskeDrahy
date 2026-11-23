import { buildNodeMap, type DialogueNode } from '../core/dialogue';
import { PASSENGER_NODES } from './dialogues';
import { NPC_NODES } from './npcs';
import { SECRET_NODES } from './secrets';

export const ALL_NODES: DialogueNode[] = [...PASSENGER_NODES, ...NPC_NODES, ...SECRET_NODES];

export function playableNodes(familyMode: boolean) {
  return buildNodeMap(ALL_NODES, familyMode);
}
