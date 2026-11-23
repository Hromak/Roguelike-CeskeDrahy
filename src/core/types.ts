/** Shared plain-data types. No Phaser imports allowed in src/core. */

export interface Text {
  cs: string;
  en: string;
}

export type Style = 'official' | 'sarcastic' | 'empathetic';
export type NpcId = 'attendant' | 'commuter' | 'dispatcher';
export type CarType = 'open' | 'compartment' | 'dining' | 'vestibule';

/** Numeric outcome of a dialogue choice, brawl, secret event... Everything optional. */
export interface Effects {
  chaos?: number;
  sanity?: number;
  stamina?: number;
  /** Anger of the passenger currently being talked to. */
  anger?: number;
  affection?: { npc: NpcId; amount: number };
  /** Marks the current NPC quest step as solved. */
  solvesQuest?: boolean;
  /** Escalates into the aisle brawl. */
  brawl?: boolean;
}

export interface IncidentDef {
  id: string;
  kind: 'passenger' | 'unit';
  mature: boolean;
  /** Earliest segment index (0-based) in which this can spawn. */
  minStation: number;
  /** Chaos per second while unresolved (before age scaling and perks). */
  chaosPerSec: number;
  /** Short label shown in the interact prompt. */
  label: Text;
  /** LED announcement when it appears. */
  announce: Text;
  /** Passenger incidents: id of the first dialogue node. */
  dialogue?: string;
  /** Unit incidents: which kind of unit is broken. */
  unitType?: 'ac' | 'heating';
  /** Preferred car types (any if omitted). */
  carTypes?: CarType[];
  /** Sprite variant 0..3. */
  look: number;
}

export interface RouteStation {
  id: string;
  name: string;
}

export interface RouteSegment {
  from: string;
  to: string;
  /** Base seconds of game time for this segment. */
  baseSeconds: number;
  /** Base delay in minutes, grows with Chaos. */
  baseDelay: number;
}
