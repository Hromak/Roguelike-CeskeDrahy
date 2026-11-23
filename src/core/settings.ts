export interface Settings {
  familyMode: boolean;
  volume: number;
  /** null = age gate not answered yet. */
  adult: boolean | null;
}

export interface BestRun {
  score: number;
  stationsReached: number;
  seed: number;
  ending: string;
}

export const DEFAULT_SETTINGS: Settings = { familyMode: false, volume: 0.5, adult: null };

const SETTINGS_KEY = 'cd-roguelike-settings';
const BEST_KEY = 'cd-roguelike-best';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): Store | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function read<T>(key: string, store: Store | undefined): T | undefined {
  try {
    const raw = store?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown, store: Store | undefined): void {
  try {
    store?.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable or full: settings simply do not persist */
  }
}

export function loadSettings(store: Store | undefined = defaultStore()): Settings {
  const s = read<Partial<Settings>>(SETTINGS_KEY, store) ?? {};
  const volume =
    typeof s.volume === 'number' ? Math.min(1, Math.max(0, s.volume)) : DEFAULT_SETTINGS.volume;
  const adult = typeof s.adult === 'boolean' ? s.adult : null;
  // Family mode is forced on for anyone who said they are not an adult.
  const familyMode = adult === false ? true : s.familyMode === true;
  return { familyMode, volume, adult };
}

export function saveSettings(s: Settings, store: Store | undefined = defaultStore()): void {
  write(SETTINGS_KEY, s, store);
}

export function loadBest(store: Store | undefined = defaultStore()): BestRun | undefined {
  return read<BestRun>(BEST_KEY, store);
}

/** Saves only if better than the stored one; returns true when a new record was set. */
export function saveBestIfBetter(run: BestRun, store: Store | undefined = defaultStore()): boolean {
  const old = loadBest(store);
  if (old && old.score >= run.score) return false;
  write(BEST_KEY, run, store);
  return true;
}
