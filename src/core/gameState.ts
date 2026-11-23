import { ANNOUNCEMENTS, stationAnnouncement } from '../content/announcements';
import { INCIDENTS } from '../content/incidents';
import { ROUTE, stationName } from '../content/route';
import { applyPerks, offerPerks, type PerkDef, type PerkId, type PerkMods } from './perks';
import { Rng, subSeed } from './rng';
import {
  TILE,
  generateTrain,
  type Interactable,
  type SpawnPoint,
  type TrainLayout,
} from './trainGenerator';
import type { Effects, IncidentDef, RouteSegment, Text } from './types';

export const clamp = (v: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, v));

export type RunStatus = 'running' | 'station' | 'won' | 'lost';
export type LossReason = 'chaos' | 'sanity';

export interface ActiveIncident {
  uid: number;
  def: IncidentDef;
  /** Tile coordinates. */
  x: number;
  y: number;
  carIndex: number;
  age: number;
  anger: number;
  /** Unit incidents are attached to a unit interactable. */
  unitId?: string;
}

export interface ScheduledIncident {
  def: IncidentDef;
  /** Segment-time (seconds since segment start) at which it spawns. */
  spawnAt: number;
  point: SpawnPoint;
  unitId?: string;
}

export type GameEvent =
  | { type: 'announce'; text: Text }
  | { type: 'incident'; incident: ActiveIncident }
  | { type: 'station'; index: number; name: string; final: boolean }
  | { type: 'won' }
  | { type: 'lost'; reason: LossReason };

export interface RunStats {
  incidentsResolved: number;
  brawlsWon: number;
  brawlsLost: number;
  secretsFound: number;
}

export interface GameOptions {
  seed: number;
  familyMode: boolean;
  route?: RouteSegment[];
  incidents?: IncidentDef[];
}

export const START_CHAOS = 10;
const SPRINT_DRAIN = 25;
const STAMINA_REGEN = 12;
const SPRINT_RESUME = 20;
export const BASE_SPEED = 120;
export const SPRINT_MULT = 1.6;

export class GameState {
  readonly seed: number;
  readonly familyMode: boolean;
  readonly layout: TrainLayout;
  readonly route: RouteSegment[];

  chaos = START_CHAOS;
  sanity = 100;
  stamina = 100;
  sprinting = false;
  private sprintLocked = false;

  status: RunStatus = 'running';
  lossReason?: LossReason;
  /** Set by the romance system once an NPC reaches the final stage. */
  trueEnding = false;
  segment = 0;
  segmentTime = 0;
  runTime = 0;
  incidents: ActiveIncident[] = [];
  schedule: ScheduledIncident[] = [];
  perks: PerkId[] = [];
  stats: RunStats = { incidentsResolved: 0, brawlsWon: 0, brawlsLost: 0, secretsFound: 0 };

  private readonly rng: Rng;
  private readonly pool: IncidentDef[];
  private nextUid = 1;
  private announceIn = 20;
  private lastDefId = '';

  constructor(opts: GameOptions) {
    this.seed = opts.seed;
    this.familyMode = opts.familyMode;
    this.route = opts.route ?? ROUTE;
    this.layout = generateTrain(opts.seed);
    this.rng = new Rng(subSeed(opts.seed, 0xe7e7));
    this.pool = (opts.incidents ?? INCIDENTS).filter((i) => !(opts.familyMode && i.mature));
  }

  // ---- derived values -------------------------------------------------------------------------

  get mods(): PerkMods {
    return applyPerks(this.perks);
  }

  get currentSegment(): RouteSegment {
    return this.route[this.segment] as RouteSegment;
  }

  /** Delay in whole minutes; grows with Chaos. */
  get delayMin(): number {
    return this.currentSegment.baseDelay + Math.floor(this.chaos / 10);
  }

  /** Late trains take longer: 1 s per delay minute. */
  get segmentDuration(): number {
    return this.currentSegment.baseSeconds + this.delayMin;
  }

  get timeLeft(): number {
    return Math.max(0, this.segmentDuration - this.segmentTime);
  }

  get nextStationName(): string {
    return stationName(this.currentSegment.to);
  }

  get isFinalSegment(): boolean {
    return this.segment >= this.route.length - 1;
  }

  get canSprint(): boolean {
    return !this.sprintLocked && this.stamina > 0;
  }

  get speed(): number {
    return BASE_SPEED * this.mods.speed * (this.sprinting ? SPRINT_MULT : 1);
  }

  /** Upcoming incidents visible thanks to the early-warning perk. */
  get warnings(): ScheduledIncident[] {
    const early = this.mods.earlyWarning;
    if (early <= 0) return [];
    return this.schedule.filter((s) => s.spawnAt - this.segmentTime <= early);
  }

  // ---- mutation helpers -----------------------------------------------------------------------

  addChaos(n: number): void {
    this.chaos = clamp(this.chaos + n);
  }

  /** Sanity losses are reduced by perks; gains are not. */
  addSanity(n: number): void {
    this.sanity = clamp(this.sanity + (n < 0 ? n * this.mods.sanityLoss : n));
  }

  addStamina(n: number): void {
    this.stamina = clamp(this.stamina + n);
  }

  /** Returns false (and spends nothing) if there is not enough Stamina. */
  spendStamina(n: number): boolean {
    if (this.stamina < n) return false;
    this.addStamina(-n);
    return true;
  }

  /** Applies the plain numeric parts of an effect; affection/quest/brawl are handled by callers. */
  applyEffects(e: Effects): GameEvent[] {
    if (e.chaos) this.addChaos(e.chaos);
    if (e.sanity) this.addSanity(e.sanity);
    if (e.stamina) this.addStamina(e.stamina);
    return this.evaluate();
  }

  resolveIncident(uid: number): boolean {
    const i = this.incidents.findIndex((x) => x.uid === uid);
    if (i < 0) return false;
    this.incidents.splice(i, 1);
    this.stats.incidentsResolved++;
    return true;
  }

  incidentAt(uid: number): ActiveIncident | undefined {
    return this.incidents.find((i) => i.uid === uid);
  }

  /** Win/loss evaluation. Loss checks run first so a dead run can never also be won. */
  evaluate(): GameEvent[] {
    if (this.status !== 'running') return [];
    if (this.chaos >= 100) return this.lose('chaos');
    if (this.sanity <= 0) return this.lose('sanity');
    return [];
  }

  private lose(reason: LossReason): GameEvent[] {
    this.status = 'lost';
    this.lossReason = reason;
    return [{ type: 'lost', reason }];
  }

  // ---- main loop ------------------------------------------------------------------------------

  /**
   * Advance the simulation. `player` is in pixels and is used to avoid spawning incidents on top
   * of the conductor.
   */
  update(
    dt: number,
    input: { sprint: boolean; moving: boolean; player: { x: number; y: number } },
  ): GameEvent[] {
    if (this.status !== 'running') return [];
    const events: GameEvent[] = [];

    // stamina
    this.sprinting = input.sprint && input.moving && this.canSprint;
    if (this.sprinting) {
      this.addStamina(-SPRINT_DRAIN * dt);
      if (this.stamina <= 0) this.sprintLocked = true;
    } else {
      this.addStamina(STAMINA_REGEN * this.mods.staminaRegen * dt);
    }
    if (this.sprintLocked && this.stamina >= SPRINT_RESUME) this.sprintLocked = false;

    this.runTime += dt;
    this.segmentTime += dt;

    // unresolved incidents raise Chaos, faster the older they get
    let chaosGain = 0;
    for (const inc of this.incidents) {
      inc.age += dt;
      chaosGain += inc.def.chaosPerSec * (1 + Math.min(1.5, inc.age / 60));
    }
    this.addChaos(chaosGain * this.mods.chaosRate * dt);

    this.refillSchedule(input.player);
    while (
      this.schedule.length > 0 &&
      (this.schedule[0] as ScheduledIncident).spawnAt <= this.segmentTime
    ) {
      const s = this.schedule.shift() as ScheduledIncident;
      const inc: ActiveIncident = {
        uid: this.nextUid++,
        def: s.def,
        x: s.point.x,
        y: s.point.y,
        carIndex: s.point.carIndex,
        age: 0,
        anger: 20,
        unitId: s.unitId,
      };
      this.incidents.push(inc);
      events.push({ type: 'incident', incident: inc });
      events.push({ type: 'announce', text: s.def.announce });
    }

    this.announceIn -= dt;
    if (this.announceIn <= 0) {
      this.announceIn = this.rng.int(25, 40);
      events.push({ type: 'announce', text: this.rng.pick(ANNOUNCEMENTS) });
    }

    events.push(...this.evaluate());
    if (this.status !== 'running') return events;

    if (this.segmentTime >= this.segmentDuration) events.push(...this.arrive());
    return events;
  }

  /** Reach the next station: leftover incidents leave angry, then win or open the perk screen. */
  private arrive(): GameEvent[] {
    const events: GameEvent[] = [];
    this.addChaos(this.incidents.length * 3);
    this.incidents = [];
    this.schedule = [];
    const final = this.isFinalSegment;
    events.push({
      type: 'station',
      index: this.segment + 1,
      name: this.nextStationName,
      final,
    });
    events.push({
      type: 'announce',
      text: stationAnnouncement(this.nextStationName, this.delayMin),
    });
    const lost = this.evaluate();
    if (lost.length > 0) return [...events, ...lost];
    if (final) {
      this.status = 'won';
      events.push({ type: 'won' });
    } else {
      this.status = 'station';
    }
    return events;
  }

  /** Called after the perk screen: depart towards the next station. */
  depart(): void {
    if (this.status !== 'station') return;
    this.segment++;
    this.segmentTime = 0;
    this.addChaos(-5);
    this.status = 'running';
  }

  offerPerks(): PerkDef[] {
    return offerPerks(new Rng(subSeed(this.seed, 0x9000 + this.segment)));
  }

  pickPerk(id: PerkId): void {
    this.perks.push(id);
  }

  // ---- incident scheduling --------------------------------------------------------------------

  /** Seconds between incidents: shrinks with station index and Chaos. */
  get spawnInterval(): number {
    return Math.max(5, 15 - this.segment * 2 - Math.floor(this.chaos / 20));
  }

  get maxIncidents(): number {
    return Math.min(8, 3 + this.segment);
  }

  /** Keep ~25 s of upcoming incidents scheduled so the early-warning perk has something to show. */
  private refillSchedule(player: { x: number; y: number }): void {
    const horizon = this.segmentTime + 25;
    let lastAt =
      this.schedule.length > 0
        ? (this.schedule[this.schedule.length - 1] as ScheduledIncident).spawnAt
        : this.segmentTime + 3;
    while (lastAt < horizon && this.schedule.length + this.incidents.length < this.maxIncidents) {
      const at =
        this.schedule.length === 0 && this.incidents.length === 0
          ? lastAt
          : lastAt + this.spawnInterval * (0.7 + this.rng.next() * 0.6);
      const next = this.makeIncident(at, player);
      if (!next) break;
      this.schedule.push(next);
      lastAt = at;
    }
  }

  private makeIncident(
    spawnAt: number,
    player: { x: number; y: number },
  ): ScheduledIncident | undefined {
    const taken = new Set([
      ...this.incidents.map((i) => i.x + ',' + i.y),
      ...this.schedule.map((i) => i.point.x + ',' + i.point.y),
    ]);
    const candidates = this.pool.filter(
      (d) => d.minStation <= this.segment && d.id !== this.lastDefId,
    );
    if (candidates.length === 0) return undefined;
    const def = this.rng.pick(candidates);
    this.lastDefId = def.id;

    if (def.kind === 'unit') {
      const units = this.layout.interactables.filter(
        (u: Interactable) =>
          u.kind === 'unit' &&
          u.unitType === def.unitType &&
          ![...this.incidents, ...this.schedule].some((i) => i.unitId === u.id),
      );
      const anyUnit =
        units.length > 0 ? units : this.layout.interactables.filter((u) => u.kind === 'unit');
      if (anyUnit.length === 0) return undefined;
      const unit = this.rng.pick(anyUnit);
      // stand in front of the wall unit
      const fy = this.layout.tiles[unit.y + 1]?.[unit.x] === 'floor' ? unit.y + 1 : unit.y - 1;
      return {
        def,
        spawnAt,
        point: { x: unit.x, y: fy, carIndex: unit.carIndex },
        unitId: unit.id,
      };
    }

    const preferred = this.layout.spawnPoints.filter(
      (p) =>
        !taken.has(p.x + ',' + p.y) &&
        Math.hypot(p.x * TILE - player.x, p.y * TILE - player.y) > 6 * TILE &&
        (!def.carTypes || def.carTypes.includes(this.layout.cars[p.carIndex]?.type ?? 'open')),
    );
    const fallback = this.layout.spawnPoints.filter((p) => !taken.has(p.x + ',' + p.y));
    const list = preferred.length > 0 ? preferred : fallback;
    if (list.length === 0) return undefined;
    return { def, spawnAt, point: this.rng.pick(list) };
  }
}

export function computeScore(s: GameState, trueEnding: boolean): number {
  const reached = s.status === 'won' ? s.route.length : s.segment;
  return (
    reached * 150 +
    Math.round(100 - s.chaos) +
    Math.round(s.sanity) +
    s.stats.incidentsResolved * 10 +
    (s.status === 'won' ? 500 : 0) +
    (trueEnding ? 500 : 0)
  );
}
