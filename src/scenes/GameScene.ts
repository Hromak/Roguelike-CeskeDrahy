import Phaser from 'phaser';
import { NPCS } from '../content/npcs';
import { GameState, type ActiveIncident, type GameEvent, type Mystery } from '../core/gameState';
import { moveWithCollision } from '../core/movement';
import { npcDef, stageFor } from '../core/romance';
import {
  AISLE_ROW,
  TILE,
  WORLD_H,
  carAt,
  type Interactable,
  type TileKind,
} from '../core/trainGenerator';
import type { NpcId, Text } from '../core/types';
import { sfx } from '../ui/audio';
import { FONT, getSettings, t } from '../ui/widgets';
import type { DialogueData, DialogueResult } from './DialogueScene';

const ZOOM = 1.5;
const INTERACT_RANGE = 1.7 * TILE;
const REPAIR_COST = 15;

type Target =
  | { kind: 'incident'; inc: ActiveIncident; x: number; y: number }
  | { kind: 'door'; it: Interactable; x: number; y: number }
  | { kind: 'npc'; npc: NpcId; x: number; y: number }
  | { kind: 'mystery'; m: Mystery; x: number; y: number };

const MARKER_STYLE = {
  fontFamily: FONT,
  fontSize: '18px',
  fontStyle: 'bold',
  stroke: '#000',
  strokeThickness: 3,
};

export class GameScene extends Phaser.Scene {
  state!: GameState;
  private seedIn = 1;
  private player!: Phaser.GameObjects.Image;
  private px = 0;
  private py = 0;
  private camX = 0;
  private camY = 0;
  private overlay = false;
  private ending = false;
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
  };
  private doorSprites: Array<{
    img: Phaser.GameObjects.Image;
    x: number;
    y: number;
    open: boolean;
  }> = [];
  private incidentSprites = new Map<number, Phaser.GameObjects.Container>();
  private indicators = new Map<string, Phaser.GameObjects.Image>();
  private npcMarkers = new Map<NpcId, Phaser.GameObjects.Text>();
  private mysterySprites = new Map<number, Phaser.GameObjects.Text>();
  private target: Target | null = null;
  private lastPrompt = '';

  constructor() {
    super('Game');
  }

  init(data: { seed?: number }): void {
    this.seedIn = data.seed ?? 1;
    this.overlay = false;
    this.ending = false;
    this.doorSprites = [];
    this.incidentSprites = new Map();
    this.indicators = new Map();
    this.npcMarkers = new Map();
    this.mysterySprites = new Map();
    this.target = null;
    this.lastPrompt = '';
  }

  create(): void {
    const settings = getSettings(this);
    this.state = new GameState({ seed: this.seedIn, familyMode: settings.familyMode });
    this.registry.set('state', this.state);
    this.drawWorld();

    const { layout } = this.state;
    this.px = layout.start.x * TILE + TILE / 2;
    this.py = layout.start.y * TILE + TILE / 2;
    this.player = this.add.image(this.px, this.py, 'player').setDepth(10);
    this.camX = this.px;
    this.camY = this.py;
    this.createNpcs();

    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.setBackgroundColor('#0b1020');
    cam.fadeIn(400);

    const kb = this.input.keyboard;
    if (!kb) throw new Error('Keyboard input unavailable');
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: kb.addKey(K.UP),
      down: kb.addKey(K.DOWN),
      left: kb.addKey(K.LEFT),
      right: kb.addKey(K.RIGHT),
      w: kb.addKey(K.W),
      a: kb.addKey(K.A),
      s: kb.addKey(K.S),
      d: kb.addKey(K.D),
      shift: kb.addKey(K.SHIFT),
      e: kb.addKey(K.E),
    };
    kb.on('keydown-ESC', () => {
      if (!this.overlay && !this.ending) this.openOverlay('Pause');
    });

    this.scene.launch('Hud');
    this.events.once('shutdown', () => {
      this.scene.stop('Hud');
      kb.removeAllListeners('keydown-ESC');
      for (const k of Object.values(this.keys)) kb.removeKey(k, true);
    });
    this.say(t('Odjezd z Olomouce. Šťastnou cestu!', 'Departing Olomouc. Have a good trip!'));
  }

  // ---- world ----------------------------------------------------------------------------------

  private drawWorld(): void {
    const { layout } = this.state;
    const img = (x: number, y: number, key: string, depth = 0) =>
      this.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, key).setDepth(depth);

    for (let y = 0; y < layout.tilesH; y++) {
      for (let x = 0; x < layout.tilesW; x++) {
        const kind = layout.tiles[y]?.[x] as TileKind;
        if (kind === 'void') continue;
        const car = carAt(layout, x);
        const aisle = Math.abs(y - AISLE_ROW) <= 1;
        const floorKey = aisle ? 'aisle' : 'floor';
        switch (kind) {
          case 'floor':
            img(x, y, floorKey);
            break;
          case 'door':
            img(x, y, floorKey);
            this.doorSprites.push({ img: img(x, y, 'door', 2), x, y, open: false });
            break;
          case 'wall': {
            const edge = car && (y === car.top || y === car.top + car.width - 1);
            img(x, y, edge ? 'wall_win' : 'wall');
            break;
          }
          default:
            img(x, y, kind); // seat / table / counter carry their own floor
        }
      }
    }
    for (const it of layout.interactables) {
      if (it.kind === 'unit') {
        img(it.x, it.y, it.unitType === 'ac' ? 'unit_ac' : 'unit_heat', 1);
      } else {
        img(it.x, it.y, it.kind === 'toilet' ? 'toilet_door' : 'comp_door', 1);
        const dot = this.add
          .image(it.x * TILE + 24, it.y * TILE + 8, it.occupied ? 'occupied' : 'free')
          .setDepth(2);
        this.indicators.set(it.id, dot);
      }
    }
  }

  // ---- helpers shared with overlays -----------------------------------------------------------

  say(text: Text): void {
    this.game.events.emit('led', text);
  }

  openOverlay(key: string, data?: object): void {
    this.overlay = true;
    this.game.events.emit('prompt', null);
    this.scene.pause();
    this.scene.launch(key, data);
  }

  closeOverlay(): void {
    this.overlay = false;
    this.scene.resume();
    // dialogues, brawls and secrets can end the run (Chaos 100 % / Sanity 0)
    if (this.state.status === 'lost') this.endRun();
  }

  // ---- NPCs and mysteries ---------------------------------------------------------------------

  private createNpcs(): void {
    for (const n of NPCS) {
      const spot = this.state.npcSpots[n.id];
      const x = spot.x * TILE + TILE / 2;
      const y = spot.y * TILE + TILE / 2;
      this.add.image(x, y, n.texture).setDepth(9);
      this.add
        .text(x, y + 16, n.name, {
          fontFamily: FONT,
          fontSize: '10px',
          color: '#ffffff',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0)
        .setDepth(9);
      this.npcMarkers.set(
        n.id,
        this.add
          .text(x, y - 24, '', MARKER_STYLE)
          .setOrigin(0.5)
          .setDepth(9),
      );
    }
  }

  /** ★ = quest step open, ♥ = relationship started. */
  private updateNpcMarkers(): void {
    const r = this.state.romance;
    for (const n of NPCS) {
      const m = this.npcMarkers.get(n.id);
      if (!m) continue;
      const quest = this.questOpen(n.id);
      const stage = stageFor(r, n.id);
      m.setText(quest ? '★' : stage === 'stranger' ? '' : '♥');
      m.setColor(quest ? '#ffd54f' : stage === 'together' ? '#ff4081' : '#f48fb1');
    }
  }

  private questOpen(npc: NpcId): boolean {
    const r = this.state.romance;
    const step = npcDef(npc).quest[r.questSteps[npc]];
    return (
      !!step &&
      this.state.segment >= step.unlockSegment &&
      r.lastQuestSegment[npc] !== this.state.segment
    );
  }

  private syncMysteries(): void {
    const live = new Set(this.state.mysteries.map((m) => m.uid));
    for (const m of this.state.mysteries) {
      if (this.mysterySprites.has(m.uid)) continue;
      const s = this.add
        .text(m.x * TILE + TILE / 2, m.y * TILE + TILE / 2 - 6, '?', {
          ...MARKER_STYLE,
          fontSize: '26px',
          color: '#b388ff',
        })
        .setOrigin(0.5)
        .setDepth(9);
      this.tweens.add({ targets: s, alpha: 0.4, yoyo: true, repeat: -1, duration: 500 });
      this.mysterySprites.set(m.uid, s);
      this.say(t('Něco podezřelého ve voze…', 'Something suspicious in the car…'));
    }
    for (const [uid, s] of this.mysterySprites) {
      if (!live.has(uid)) {
        s.destroy();
        this.mysterySprites.delete(uid);
      }
    }
  }

  // ---- dialogue / brawl round trips -----------------------------------------------------------

  private startDialogue(data: DialogueData): void {
    this.openOverlay('Dialogue', data);
  }

  /** Called by the dialogue scene when the conversation ended. Game stays paused until we say so. */
  afterDialogue(data: DialogueData, result: DialogueResult): void {
    if (this.state.status === 'lost') {
      this.closeOverlay();
      return;
    }
    if (result.brawl) {
      this.scene.launch('Brawl', { incidentUid: data.incidentUid });
      return;
    }
    this.resolveAfterTalk(data.incidentUid);
    this.closeOverlay();
  }

  /** Called by the brawl scene. A won brawl settles the incident; a lost one leaves it angrier. */
  afterBrawl(won: boolean, incidentUid?: number): void {
    if (won) this.resolveAfterTalk(incidentUid);
    else {
      const inc = incidentUid === undefined ? undefined : this.state.incidentAt(incidentUid);
      if (inc) inc.anger = Math.min(100, inc.anger + 30);
    }
    this.closeOverlay();
  }

  private resolveAfterTalk(uid?: number): void {
    if (uid === undefined) return;
    const inc = this.state.incidentAt(uid);
    if (inc)
      this.finishIncident(inc, t('Cestující je vyřízený.', 'The passenger has been dealt with.'));
  }

  // ---- loop -----------------------------------------------------------------------------------

  update(_time: number, delta: number): void {
    if (this.overlay || this.ending) return;
    const dt = Math.min(delta, 50) / 1000;
    const k = this.keys;
    const dx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    const dy = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    const moving = dx !== 0 || dy !== 0;

    const events = this.state.update(dt, {
      sprint: k.shift.isDown,
      moving,
      player: { x: this.px, y: this.py },
    });

    if (moving) {
      const len = Math.hypot(dx, dy);
      const step = this.state.speed * dt;
      const p = moveWithCollision(
        this.state.layout,
        this.px,
        this.py,
        (dx / len) * step,
        (dy / len) * step,
      );
      this.px = p.x;
      this.py = p.y;
      if (dx !== 0) this.player.setFlipX(dx < 0);
    }
    this.player.setPosition(this.px, this.py).setDepth(10 + this.py / 1000);

    this.updateDoors();
    this.updateCamera();
    this.syncMysteries();
    this.updateNpcMarkers();
    this.updateTarget();
    if (Phaser.Input.Keyboard.JustDown(k.e)) this.interact();
    for (const ev of events) this.handle(ev);
  }

  private updateDoors(): void {
    let anyOpening = false;
    for (const d of this.doorSprites) {
      const near = Math.hypot(d.x * TILE + 16 - this.px, d.y * TILE + 16 - this.py) < 2.4 * TILE;
      if (near !== d.open) {
        d.open = near;
        d.img.setTexture(near ? 'door_open' : 'door');
        if (near) anyOpening = true;
      }
    }
    if (anyOpening) sfx.door(this);
  }

  /** Camera follows the player but stays inside the current car. */
  private updateCamera(): void {
    const cam = this.cameras.main;
    const car = carAt(this.state.layout, Math.floor(this.px / TILE));
    const vw = cam.width / ZOOM;
    const vh = cam.height / ZOOM;
    const clampAxis = (v: number, lo: number, hi: number) =>
      hi - lo < vw ? (lo + hi) / 2 : Phaser.Math.Clamp(v, lo, hi);
    let tx = this.px;
    if (car) {
      const lo = car.x0 * TILE + vw / 2;
      const hi = (car.x0 + car.length) * TILE - vw / 2;
      tx = clampAxis(this.px, lo, hi);
    }
    // never let the car clamp push the conductor off screen (door between cars)
    const m = vw / 2 - 64;
    tx = Phaser.Math.Clamp(tx, this.px - m, this.px + m);
    const ty = Phaser.Math.Clamp(this.py, vh / 2, WORLD_H * TILE - vh / 2);
    this.camX += (tx - this.camX) * 0.12;
    this.camY += (ty - this.camY) * 0.12;
    cam.centerOn(this.camX, this.camY);
  }

  // ---- interaction ----------------------------------------------------------------------------

  private updateTarget(): void {
    let best: Target | null = null;
    let bestD = INTERACT_RANGE;
    for (const inc of this.state.incidents) {
      const x = inc.x * TILE + TILE / 2;
      const y = inc.y * TILE + TILE / 2;
      const d = Math.hypot(x - this.px, y - this.py);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'incident', inc, x, y };
      }
    }
    for (const it of this.state.layout.interactables) {
      if (it.kind === 'unit') continue;
      const x = it.x * TILE + TILE / 2;
      const y = it.y * TILE + TILE / 2;
      const d = Math.hypot(x - this.px, y - this.py);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'door', it, x, y };
      }
    }
    for (const n of NPCS) {
      const spot = this.state.npcSpots[n.id];
      const x = spot.x * TILE + TILE / 2;
      const y = spot.y * TILE + TILE / 2;
      const d = Math.hypot(x - this.px, y - this.py);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'npc', npc: n.id, x, y };
      }
    }
    for (const m of this.state.mysteries) {
      const x = m.x * TILE + TILE / 2;
      const y = m.y * TILE + TILE / 2;
      const d = Math.hypot(x - this.px, y - this.py);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'mystery', m, x, y };
      }
    }
    this.target = best;
    const text = best ? this.promptFor(best) : null;
    const key = text ? text.cs : '';
    if (key !== this.lastPrompt) {
      this.lastPrompt = key;
      this.game.events.emit('prompt', text);
    }
  }

  private promptFor(tg: Target): Text {
    if (tg.kind === 'incident') {
      const d = tg.inc.def;
      return d.kind === 'unit'
        ? t(
            `[E] Opravit: ${d.label.cs} (−${REPAIR_COST} výdrže)`,
            `[E] Repair: ${d.label.en} (−${REPAIR_COST} stamina)`,
          )
        : t(`[E] Řešit: ${d.label.cs}`, `[E] Handle: ${d.label.en}`);
    }
    if (tg.kind === 'npc') {
      const d = npcDef(tg.npc);
      return t(
        `[E] Promluvit s: ${d.name} (${d.role.cs})`,
        `[E] Talk to: ${d.name} (${d.role.en})`,
      );
    }
    if (tg.kind === 'mystery')
      return t('[E] Prověřit podezřelé místo', '[E] Investigate the suspicious spot');
    return tg.it.kind === 'toilet'
      ? t('[E] Zkusit dveře záchodu', '[E] Try the toilet door')
      : t('[E] Zkusit dveře kupé', '[E] Try the compartment door');
  }

  private interact(): void {
    const tg = this.target;
    if (!tg) return;
    sfx.blip(this);
    switch (tg.kind) {
      case 'incident':
        this.handleIncident(tg.inc);
        break;
      case 'npc':
        this.talkToNpc(tg.npc);
        break;
      case 'mystery':
        this.startSecret(this.state.investigate(tg.m.uid));
        break;
      case 'door':
        this.tryDoor(tg.it);
        break;
    }
  }

  private startSecret(node: string | undefined): void {
    if (node) this.startDialogue({ startId: node });
  }

  private tryDoor(it: Interactable): void {
    if (!it.occupied) {
      this.say(t('Dveře jsou volné. Nikdo uvnitř.', 'The door is free. Nobody inside.'));
      return;
    }
    const node = this.state.openDoor(it);
    if (!node) {
      this.say(
        t('Tady už se nic zajímavého neděje.', 'Nothing interesting is happening here any more.'),
      );
      return;
    }
    this.indicators.get(it.id)?.setTexture('free');
    this.startSecret(node);
  }

  private talkToNpc(npc: NpcId): void {
    const talk = this.state.npcTalk(npc);
    const d = npcDef(npc);
    if (!talk) {
      this.say(
        t(
          `${d.name} má teď plné ruce práce. Zkus to na další stanici.`,
          `${d.name} is busy right now. Try again at the next station.`,
        ),
      );
      return;
    }
    this.startDialogue({ startId: talk.node, npc });
  }

  private handleIncident(inc: ActiveIncident): void {
    if (inc.def.kind === 'unit') {
      if (!this.state.spendStamina(REPAIR_COST)) {
        this.say(t('Nemáš dost výdrže na opravu.', 'Not enough stamina to repair this.'));
        return;
      }
      this.state.addChaos(-8);
      this.finishIncident(inc, t('Opraveno kleštěmi a vírou.', 'Fixed with pliers and faith.'));
      return;
    }
    const start = inc.def.dialogue;
    if (start && this.state.nodes.has(start)) {
      // anger grows the longer the passenger waits
      const anger = Math.min(90, inc.anger + inc.age * 0.4);
      this.startDialogue({ startId: start, anger, incidentUid: inc.uid });
      return;
    }
    this.state.addChaos(-8);
    this.finishIncident(inc, t('Vyřešeno podle předpisu.', 'Resolved by the book.'));
  }

  finishIncident(inc: ActiveIncident, msg: Text): void {
    if (!this.state.resolveIncident(inc.uid)) return;
    this.removeIncidentSprite(inc.uid);
    sfx.good(this);
    this.say(msg);
  }

  // ---- events ---------------------------------------------------------------------------------

  private handle(ev: GameEvent): void {
    switch (ev.type) {
      case 'announce':
        this.say(ev.text);
        break;
      case 'incident':
        this.addIncidentSprite(ev.incident);
        break;
      case 'station':
        sfx.chime(this);
        this.game.events.emit(
          'banner',
          t(ev.name, `Station ${ev.index} / ${this.state.route.length}`),
        );
        this.dropIncidentSprites();
        if (!ev.final && this.state.status === 'station') this.openOverlay('Perk');
        break;
      case 'won':
      case 'lost':
        this.endRun();
        break;
    }
  }

  private endRun(): void {
    if (this.ending) return;
    this.ending = true;
    this.game.events.emit('prompt', null);
    if (this.state.status === 'lost') sfx.bad(this);
    this.dropIncidentSprites();
    this.time.delayedCall(1200, () => {
      this.cameras.main.fadeOut(400);
      this.time.delayedCall(450, () => this.scene.start('End', { state: this.state }));
    });
  }

  private addIncidentSprite(inc: ActiveIncident): void {
    const c = this.add.container(inc.x * TILE + TILE / 2, inc.y * TILE + TILE / 2).setDepth(9);
    if (inc.def.kind === 'passenger') c.add(this.add.image(0, 0, `passenger${inc.def.look % 4}`));
    const mark = this.add
      .text(0, -26, '!', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#ff5252',
        fontStyle: 'bold',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    c.add(mark);
    this.tweens.add({ targets: mark, y: -32, yoyo: true, repeat: -1, duration: 400 });
    this.incidentSprites.set(inc.uid, c);
    sfx.blip(this);
  }

  removeIncidentSprite(uid: number): void {
    const c = this.incidentSprites.get(uid);
    if (!c) return;
    this.incidentSprites.delete(uid);
    this.tweens.add({ targets: c, alpha: 0, duration: 250, onComplete: () => c.destroy() });
  }

  private dropIncidentSprites(): void {
    for (const uid of [...this.incidentSprites.keys()]) this.removeIncidentSprite(uid);
  }
}
