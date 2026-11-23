import Phaser from 'phaser';
import { NPCS } from '../content/npcs';
import { perkDef, type PerkId } from '../core/perks';
import { TILE } from '../core/trainGenerator';
import { QUEST_LENGTH, stageFor, type Stage } from '../core/romance';
import type { GameState } from '../core/gameState';
import type { Text } from '../core/types';
import { COL } from '../ui/textures';
import { BiText, FONT, H, LED_FONT, W } from '../ui/widgets';

const STAGE_LABEL: Record<Stage, string> = {
  stranger: 'Cizinec / Stranger',
  friendly: 'Přátelé / Friendly',
  interested: 'Zájem / Interested',
  together: 'Spolu / Together',
};

const LED_H = 58;
const MAP_S = 6;
const LED_SPEED = 80;

/** Overlay scene: bars, station timer, perks and the amber dot-matrix LED ticker. */
export class HudScene extends Phaser.Scene {
  private state!: GameState;
  private bars!: Phaser.GameObjects.Graphics;
  private barLabels: Phaser.GameObjects.Text[] = [];
  private stationText!: Phaser.GameObjects.Text;
  private stationEn!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private delayText!: Phaser.GameObjects.Text;
  private warnText!: Phaser.GameObjects.Text;
  private perkLayer!: Phaser.GameObjects.Container;
  private perkSig = '';
  private romanceText!: Phaser.GameObjects.Text;
  private mapGfx!: Phaser.GameObjects.Graphics;
  private mapUi!: Phaser.GameObjects.Container;
  private mapOpen = false;
  private ledCs!: Phaser.GameObjects.Text;
  private ledEn!: Phaser.GameObjects.Text;
  private queue: Text[] = [];
  private ledBusy = false;
  private prompt!: BiText;
  private banner!: BiText;

  constructor() {
    super('Hud');
  }

  create(): void {
    this.state = this.registry.get('state') as GameState;
    this.queue = [];
    this.ledBusy = false;
    this.perkSig = '';
    this.barLabels = [];

    this.bars = this.add.graphics();
    const labels = ['Chaos ve vlaku / Train Chaos', 'Nervy / Sanity', 'Výdrž / Stamina'];
    labels.forEach((l, i) => {
      this.barLabels.push(
        this.add.text(18, 12 + i * 26, l, { fontFamily: FONT, fontSize: '11px', color: '#ffffff' }),
      );
    });

    this.stationText = this.add
      .text(W - 16, 10, '', {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0);
    this.stationEn = this.add
      .text(W - 16, 30, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#aab7c9',
        fontStyle: 'italic',
      })
      .setOrigin(1, 0);
    this.timerText = this.add
      .text(W - 16, 44, '', {
        fontFamily: LED_FONT,
        fontSize: '22px',
        color: '#ffb000',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0);
    this.delayText = this.add
      .text(W - 16, 72, '', { fontFamily: FONT, fontSize: '13px', color: '#ff8a80' })
      .setOrigin(1, 0);
    this.warnText = this.add
      .text(W / 2, 12, '', {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#ffe082',
        align: 'center',
      })
      .setOrigin(0.5, 0);
    this.perkLayer = this.add.container(16, H - LED_H - 34);
    this.createMap();
    this.romanceText = this.add.text(18, 92, '', {
      fontFamily: FONT,
      fontSize: '11px',
      color: '#f8bbd0',
      lineSpacing: 2,
      stroke: '#000',
      strokeThickness: 2,
    });

    // LED panel: black box, amber text, dot-matrix grid overlay.
    this.add.rectangle(W / 2, H - LED_H / 2, W, LED_H, 0x0a0500).setStrokeStyle(2, 0x4b3a12);
    const mask = this.make.graphics({ x: 0, y: 0 }, false);
    mask.fillRect(8, H - LED_H + 2, W - 16, LED_H - 4);
    const maskObj = mask.createGeometryMask();
    this.ledCs = this.add
      .text(W, H - LED_H + 5, '', {
        fontFamily: LED_FONT,
        fontSize: '19px',
        color: '#ffb000',
        fontStyle: 'bold',
      })
      .setMask(maskObj);
    this.ledEn = this.add
      .text(W, H - LED_H + 31, '', { fontFamily: LED_FONT, fontSize: '15px', color: '#b87d00' })
      .setMask(maskObj);
    this.add.tileSprite(W / 2, H - LED_H / 2, W - 16, LED_H - 4, 'led_dots').setAlpha(0.55);

    this.prompt = new BiText(
      this,
      W / 2,
      H - LED_H - 66,
      { cs: '', en: '' },
      { csSize: 16, enSize: 11, color: '#ffffff' },
    );
    this.banner = new BiText(
      this,
      W / 2,
      170,
      { cs: '', en: '' },
      { csSize: 40, enSize: 18, color: '#ffb000' },
    );
    this.banner.setAlpha(0);

    const onLed = (text: Text) => this.say(text);
    const onPrompt = (text: Text | null) => {
      this.prompt.setVisible(!!text);
      if (text) this.prompt.setBi(text);
    };
    const onBanner = (text: Text) => {
      this.banner.setBi(text);
      this.banner.setAlpha(1);
      this.tweens.add({ targets: this.banner, alpha: 0, delay: 1800, duration: 700 });
    };
    this.game.events.on('led', onLed);
    this.game.events.on('prompt', onPrompt);
    this.game.events.on('banner', onBanner);
    this.events.once('shutdown', () => {
      this.game.events.off('led', onLed);
      this.game.events.off('prompt', onPrompt);
      this.game.events.off('banner', onBanner);
    });
    onPrompt(null);
    this.say({
      cs: `Vítejte na palubě. Příští stanice: ${this.state.nextStationName}.`,
      en: `Welcome aboard. Next station: ${this.state.nextStationName}.`,
    });
  }

  private say(text: Text): void {
    this.queue.push(text);
    if (this.queue.length > 3) this.queue.shift();
  }

  update(_time: number, delta: number): void {
    const s = this.state;
    this.drawBars();
    const left = Math.ceil(s.timeLeft);
    this.stationText.setText(`Příští / Next: ${s.nextStationName}`);
    this.stationEn.setText(`Stanice ${s.segment + 1} / ${s.route.length}`);
    this.timerText.setText(
      `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`,
    );
    this.delayText.setText(`zpoždění / delay +${s.delayMin} min`);

    const w = s.warnings[0];
    this.warnText.setText(
      w
        ? `» Za ${Math.max(0, Math.ceil(w.spawnAt - s.segmentTime))} s: ${w.def.label.cs}\n${w.def.label.en}`
        : '',
    );
    this.drawPerks();
    this.drawRomance();
    if (this.mapOpen) this.drawMap();
    this.runLed(delta);
  }

  private drawBars(): void {
    const s = this.state;
    const g = this.bars;
    g.clear();
    const rows: Array<[number, number]> = [
      [s.chaos, s.chaos > 70 ? 0xd7263d : s.chaos > 40 ? 0xf5a623 : 0x4caf50],
      [s.sanity, s.sanity < 30 ? 0xd7263d : 0x4fc3f7],
      [s.stamina, 0xffd54f],
    ];
    rows.forEach(([v, color], i) => {
      const y = 26 + i * 26;
      g.fillStyle(0x000000, 0.65);
      g.fillRect(16, y, 204, 10);
      g.fillStyle(color, 1);
      g.fillRect(18, y + 2, Math.max(0, (200 * v) / 100), 6);
      g.lineStyle(1, 0xffffff, 0.7);
      g.strokeRect(16, y, 204, 10);
    });
    (this.barLabels[0] as Phaser.GameObjects.Text).setText(
      `Chaos ve vlaku / Train Chaos  ${Math.round(s.chaos)} %`,
    );
    (this.barLabels[1] as Phaser.GameObjects.Text).setText(
      `Nervy / Sanity  ${Math.round(s.sanity)}`,
    );
    (this.barLabels[2] as Phaser.GameObjects.Text).setText(
      `Výdrž / Stamina  ${Math.round(s.stamina)}`,
    );
  }

  private createMap(): void {
    this.mapOpen = false;
    const layout = this.state.layout;
    const w = layout.tilesW * MAP_S;
    const x0 = (W - w) / 2;
    this.mapUi = this.add.container(0, 0).setDepth(50).setVisible(false);
    this.mapUi.add(
      this.add.rectangle(W / 2, 250, W - 24, 280, 0x0b1020, 0.93).setStrokeStyle(3, 0x6f93c4),
    );
    this.mapUi.add(
      this.add
        .text(W / 2, 124, 'Mapa vlaku / Train map   [M] zavřít / close', {
          fontFamily: FONT,
          fontSize: '15px',
          color: '#ffb000',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    const names: Record<string, string> = {
      open: '2. třída',
      compartment: 'Kupé',
      dining: 'Jídelní vůz',
      vestibule: 'WC / vestibul',
    };
    for (const car of layout.cars) {
      this.mapUi.add(
        this.add
          .text(x0 + (car.x0 + car.length / 2) * MAP_S, 306, names[car.type] ?? car.type, {
            fontFamily: FONT,
            fontSize: '11px',
            color: '#cfd8dc',
          })
          .setOrigin(0.5, 0),
      );
    }
    this.mapUi.add(
      this.add
        .text(W / 2, 332, '● ty   ● pasažér s problémem   ♥ NPC   ? záhada', {
          fontFamily: FONT,
          fontSize: '12px',
          color: '#aab7c9',
        })
        .setOrigin(0.5, 0),
    );
    this.mapGfx = this.add.graphics().setDepth(51).setVisible(false);
    this.input.keyboard?.on('keydown-M', () => this.toggleMap());
    this.events.once('shutdown', () => this.input.keyboard?.removeAllListeners('keydown-M'));
  }

  private toggleMap(): void {
    this.mapOpen = !this.mapOpen;
    this.mapUi.setVisible(this.mapOpen);
    this.mapGfx.setVisible(this.mapOpen);
  }

  private drawMap(): void {
    const s = this.state;
    const l = s.layout;
    const w = l.tilesW * MAP_S;
    const x0 = (W - w) / 2;
    const y0 = 262 - (l.tilesH * MAP_S) / 2 - 36 + 36;
    const g = this.mapGfx;
    g.clear();
    const colors: Record<string, number> = {
      floor: 0x5a7ca6,
      door: 0xf2f4f7,
      wall: 0x9aa5b1,
      seat: 0x1b3a6b,
      table: 0xb08968,
      counter: 0xcfd8dc,
    };
    for (let y = 0; y < l.tilesH; y++) {
      for (let x = 0; x < l.tilesW; x++) {
        const k = l.tiles[y]?.[x];
        if (!k || k === 'void') continue;
        g.fillStyle(colors[k] ?? 0x000000, 1);
        g.fillRect(x0 + x * MAP_S, y0 + y * MAP_S, MAP_S, MAP_S);
      }
    }
    const dot = (tx: number, ty: number, color: number, r: number) => {
      g.fillStyle(color, 1);
      g.fillCircle(x0 + (tx + 0.5) * MAP_S, y0 + (ty + 0.5) * MAP_S, r);
    };
    for (const m of s.mysteries) dot(m.x, m.y, 0xb388ff, 4);
    for (const n of NPCS) dot(s.npcSpots[n.id].x, s.npcSpots[n.id].y, 0xff80ab, 4);
    for (const i of s.incidents) dot(i.x, i.y, 0xff3d3d, 4);
    const game = this.scene.get('Game') as unknown as { px: number; py: number };
    const blink = Math.floor(this.time.now / 300) % 2 === 0;
    dot(game.px / TILE - 0.5, game.py / TILE - 0.5, blink ? 0xffffff : 0xffd54f, 5);
  }

  private drawRomance(): void {
    const r = this.state.romance;
    const lines = NPCS.map((n) => {
      const stage = STAGE_LABEL[stageFor(r, n.id)];
      const quest = `${r.questSteps[n.id]}/${QUEST_LENGTH}`;
      const mark = r.chosen === n.id ? '♥♥' : '♥';
      return `${mark} ${n.name}: ${stage} · ${Math.round(r.affection[n.id])} · ★${quest}`;
    });
    this.romanceText.setText(lines.join('\n'));
  }

  private drawPerks(): void {
    const counts = new Map<PerkId, number>();
    for (const p of this.state.perks) counts.set(p, (counts.get(p) ?? 0) + 1);
    const sig = [...counts.entries()].join('|');
    if (sig === this.perkSig) return;
    this.perkSig = sig;
    this.perkLayer.removeAll(true);
    let x = 0;
    for (const [id, n] of counts) {
      const def = perkDef(id);
      const box = this.add.rectangle(x + 14, 14, 28, 28, COL.blue).setStrokeStyle(2, COL.amber);
      const letter = this.add
        .text(x + 14, 14, def.icon, {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      this.perkLayer.add([box, letter]);
      if (n > 1) {
        this.perkLayer.add(
          this.add
            .text(x + 28, 28, `×${n}`, {
              fontFamily: FONT,
              fontSize: '11px',
              color: '#ffb000',
              fontStyle: 'bold',
            })
            .setOrigin(1, 1),
        );
      }
      x += 34;
    }
  }

  private runLed(delta: number): void {
    if (this.ledBusy) {
      this.ledCs.x -= (LED_SPEED * delta) / 1000;
      this.ledEn.x -= (LED_SPEED * delta) / 1000;
      if (this.ledCs.x + this.ledCs.width < 0 && this.ledEn.x + this.ledEn.width < 0) {
        this.ledBusy = false;
      }
      return;
    }
    const next = this.queue.shift();
    if (!next) return;
    this.ledCs.setText(next.cs).setX(W);
    this.ledEn.setText(next.en).setX(W);
    this.ledBusy = true;
  }
}
