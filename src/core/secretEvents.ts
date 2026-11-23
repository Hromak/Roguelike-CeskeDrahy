import { SECRETS } from '../content/secrets';
import type { Rng } from './rng';

export type SecretKind = 'toilet' | 'compartment' | 'random';

export interface SecretEvent {
  id: string;
  kind: SecretKind;
  mature: boolean;
  /** First dialogue node of the event (see content/secrets.ts). */
  node: string;
}

/** Secret events available in this mode (Family mode drops every mature one). */
export function availableSecrets(
  kind: SecretKind,
  familyMode: boolean,
  used: ReadonlySet<string> = new Set(),
  all: readonly SecretEvent[] = SECRETS,
): SecretEvent[] {
  const pool = all.filter((s) => s.kind === kind && !(familyMode && s.mature));
  const fresh = pool.filter((s) => !used.has(s.id));
  return fresh.length > 0 ? fresh : pool;
}

export function rollSecret(
  rng: Rng,
  kind: SecretKind,
  familyMode: boolean,
  used: ReadonlySet<string> = new Set(),
  all: readonly SecretEvent[] = SECRETS,
): SecretEvent | undefined {
  const pool = availableSecrets(kind, familyMode, used, all);
  return pool.length > 0 ? rng.pick(pool) : undefined;
}

/** How often a random secret appears: roughly once per 2 segments, rolled every 30 s. */
export const RANDOM_SECRET_CHANCE = 0.25;
export const RANDOM_SECRET_INTERVAL = 30;
export const RANDOM_SECRET_LIFETIME = 45;
