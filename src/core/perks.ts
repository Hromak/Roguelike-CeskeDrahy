import type { Rng } from './rng';
import type { Text } from './types';

export interface PerkMods {
  /** Movement speed multiplier. */
  speed: number;
  /** Seconds in advance that incoming incidents are shown. */
  earlyWarning: number;
  /** Brawl stun power multiplier. */
  brawlStun: number;
  /** Romance affection gain multiplier. */
  romanceGain: number;
  /** Stamina regeneration multiplier. */
  staminaRegen: number;
  /** Multiplier on Chaos growth from unresolved incidents. */
  chaosRate: number;
  /** Brawl hit-zone size multiplier. */
  brawlZone: number;
  /** Multiplier on Sanity losses. */
  sanityLoss: number;
}

export type PerkId =
  'coffee' | 'app' | 'pliers' | 'charm' | 'thermos' | 'vest' | 'megaphone' | 'stressball';

export interface PerkDef {
  id: PerkId;
  name: Text;
  desc: Text;
  /** Additive deltas on top of the base multipliers (see applyPerks). */
  delta: Partial<PerkMods>;
  icon: string;
}

export const PERKS: PerkDef[] = [
  {
    id: 'coffee',
    name: { cs: 'Káva z jídelního vozu', en: 'Dining car coffee' },
    desc: { cs: '+30 % rychlost pohybu', en: '+30% movement speed' },
    delta: { speed: 0.3 },
    icon: 'K',
  },
  {
    id: 'app',
    name: { cs: 'Aplikace Můj vlak', en: 'My Train app' },
    desc: { cs: 'Stížnosti vidíš o 20 s dřív', en: 'See incoming complaints 20 s early' },
    delta: { earlyWarning: 20 },
    icon: 'A',
  },
  {
    id: 'pliers',
    name: { cs: 'Průvodcovské kleště', en: 'Conductor’s pliers' },
    desc: { cs: '+25 % síla omráčení v rvačce', en: '+25% brawl stun power' },
    delta: { brawlStun: 0.25 },
    icon: 'P',
  },
  {
    id: 'charm',
    name: { cs: 'Šarm v uniformě', en: 'Charm in uniform' },
    desc: { cs: '+25 % zisk sympatií', en: '+25% romance gain' },
    delta: { romanceGain: 0.25 },
    icon: 'S',
  },
  {
    id: 'thermos',
    name: { cs: 'Termoska s čajem', en: 'Thermos of tea' },
    desc: { cs: '+50 % regenerace výdrže', en: '+50% stamina regeneration' },
    delta: { staminaRegen: 0.5 },
    icon: 'T',
  },
  {
    id: 'vest',
    name: { cs: 'Reflexní vesta', en: 'Hi-vis vest' },
    desc: { cs: '−20 % růst Chaosu z incidentů', en: '−20% Chaos growth from incidents' },
    delta: { chaosRate: -0.2 },
    icon: 'V',
  },
  {
    id: 'megaphone',
    name: { cs: 'Megafon', en: 'Megaphone' },
    desc: { cs: '+20 % zóna zásahu v rvačce', en: '+20% brawl hit zone' },
    delta: { brawlZone: 0.2 },
    icon: 'M',
  },
  {
    id: 'stressball',
    name: { cs: 'Antistresový míček', en: 'Stress ball' },
    desc: { cs: '−25 % ztráty Nervů', en: '−25% Sanity loss' },
    delta: { sanityLoss: -0.25 },
    icon: 'N',
  },
];

const BASE: PerkMods = {
  speed: 1,
  earlyWarning: 0,
  brawlStun: 1,
  romanceGain: 1,
  staminaRegen: 1,
  chaosRate: 1,
  brawlZone: 1,
  sanityLoss: 1,
};

/** Caps keep stacked perks from breaking the game (e.g. Chaos never fully ignored). */
const LIMITS: Record<keyof PerkMods, [number, number]> = {
  speed: [1, 2.2],
  earlyWarning: [0, 40],
  brawlStun: [1, 3],
  romanceGain: [1, 3],
  staminaRegen: [1, 3],
  chaosRate: [0.4, 1],
  brawlZone: [1, 2],
  sanityLoss: [0.25, 1],
};

export function perkDef(id: PerkId): PerkDef {
  const p = PERKS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown perk ${id}`);
  return p;
}

/** Deltas are summed, so the order of picks never matters and duplicates stack linearly. */
export function applyPerks(owned: readonly PerkId[]): PerkMods {
  const mods: PerkMods = { ...BASE };
  for (const id of owned) {
    for (const [k, v] of Object.entries(perkDef(id).delta) as Array<[keyof PerkMods, number]>) {
      mods[k] += v;
    }
  }
  for (const k of Object.keys(mods) as Array<keyof PerkMods>) {
    const [lo, hi] = LIMITS[k];
    mods[k] = Math.min(hi, Math.max(lo, +mods[k].toFixed(4)));
  }
  return mods;
}

/** Offer `count` distinct perks (seeded). */
export function offerPerks(rng: Rng, count = 3): PerkDef[] {
  return rng.shuffle(PERKS).slice(0, count);
}
