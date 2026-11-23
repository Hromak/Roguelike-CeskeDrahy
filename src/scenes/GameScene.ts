import Phaser from 'phaser';
import { GameState, type ActiveIncident, type GameEvent } from '../core/gameState';
import { moveWithCollision } from '../core/movement';
import {
  AISLE_ROW,
  TILE,
  WORLD_H,
  carAt,
  type Interactable,
  type TileKind,
} from '../core/trainGenerator';
import type { Text } from '../core/types';
import { sfx } from '../ui/audio';
import { FONT, getSettings, t } from '../ui/widgets';

const ZOOM = 1.5;
const INTERACT_RANGE = 1.7 * TILE;
const REPAIR_COST = 15;

type Target =
  | { kind: 'incident'; inc: ActiveIncident; x: number; y: number }
  | { kind: 'door'; it: Interactable; x: number; y: number };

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
    return tg.it.kind === 'toilet'
      ? t('[E] Zkusit dveře záchodu', '[E] Try the toilet door')
      : t('[E] Zkusit dveře kupé', '[E] Try the compartment door');
  }

  private interact(): void {
    const tg = this.target;
    if (!tg) return;
    sfx.blip(this);
    if (tg.kind === 'incident') {
      this.handleIncident(tg.inc);
    } else {
      const free = !tg.it.occupied;
      this.say(
        free
          ? t('Dveře jsou volné. Nikdo uvnitř.', 'The door is free. Nobody inside.')
          : t('Obsazeno. Zevnitř se ozve zakašlání.', 'Occupied. A cough comes from inside.'),
      );
    }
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
    // Branching dialogue arrives in phase 2; until then a passenger is settled by the protocol.
    this.state.addChaos(-8);
    this.state.addSanity(-2);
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
