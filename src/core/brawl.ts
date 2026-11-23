import type { PerkMods } from './perks';

export const BRAWL_STAMINA_PER_ROUND = 6;
/** Seconds the marker may run before the round counts as a miss. */
export const ROUND_TIMEOUT = 3;
const BASE_ZONE = 0.2;
const BASE_SPEED = 0.9; // marker crossings per second

export interface BrawlParams {
  rounds: number;
  stamina: number;
  mods: Pick<PerkMods, 'brawlStun' | 'brawlZone'>;
}

export type RoundResult = 'hit' | 'miss';

/**
 * Timed-hit minigame. A marker bounces over a bar in [0,1]; pressing Space while it is inside the
 * hit zone stuns the troublemaker. Pure logic: the scene only feeds time and key presses.
 */
export class Brawl {
  readonly rounds: number;
  readonly zoneWidth: number;
  readonly stunPerHit: number;
  readonly toughness: number;
  round = 0;
  hits = 0;
  stun = 0;
  results: RoundResult[] = [];
  marker = 0;
  zoneCenter = 0.5;
  private phase = 0;
  private roundTime = 0;
  private readonly rand: () => number;
  private readonly speed: number;

  /** `rand` is injected (seeded) so brawls are reproducible. */
  constructor(p: BrawlParams, rand: () => number) {
    this.rounds = Math.max(3, Math.min(5, p.rounds));
    // low stamina shrinks the zone down to 60 %
    const staminaFactor = 0.6 + 0.4 * (Math.max(0, Math.min(100, p.stamina)) / 100);
    this.zoneWidth = Math.min(0.6, BASE_ZONE * p.mods.brawlZone * staminaFactor);
    this.stunPerHit = p.mods.brawlStun;
    this.toughness = 0.65 * this.rounds;
    this.rand = rand;
    this.speed = BASE_SPEED + 0.08 * this.rounds;
    this.newZone();
  }

  private newZone(): void {
    const half = this.zoneWidth / 2;
    this.zoneCenter = half + this.rand() * (1 - this.zoneWidth);
    this.roundTime = 0;
  }

  get finished(): boolean {
    return this.round >= this.rounds;
  }

  /** Opponent stunned enough: victory, even before the last round. */
  get won(): boolean {
    return this.stun >= this.toughness;
  }

  /** The brawl is over: won early or all rounds played. */
  get over(): boolean {
    return this.won || this.finished;
  }

  get inZone(): boolean {
    return Math.abs(this.marker - this.zoneCenter) <= this.zoneWidth / 2;
  }

  /** Advance the marker; returns a result if the round timed out. */
  update(dt: number): RoundResult | undefined {
    if (this.over) return undefined;
    this.phase += dt * this.speed * 2;
    const p = this.phase % 2;
    this.marker = p <= 1 ? p : 2 - p;
    this.roundTime += dt;
    if (this.roundTime >= ROUND_TIMEOUT) return this.resolve(false);
    return undefined;
  }

  /** Player pressed Space. */
  press(): RoundResult | undefined {
    if (this.over) return undefined;
    return this.resolve(this.inZone);
  }

  private resolve(hit: boolean): RoundResult {
    const r: RoundResult = hit ? 'hit' : 'miss';
    this.results.push(r);
    if (hit) {
      this.hits++;
      this.stun += this.stunPerHit;
    }
    this.round++;
    if (!this.finished) this.newZone();
    return r;
  }
}

export interface BrawlReward {
  chaos: number;
  sanity: number;
}

export function brawlReward(won: boolean): BrawlReward {
  return won ? { chaos: -12, sanity: 0 } : { chaos: 10, sanity: -15 };
}

/** Rounds scale with how far into the journey the brawl happens. */
export function brawlRounds(segment: number): number {
  return Math.min(5, 3 + Math.floor(segment / 2));
}
