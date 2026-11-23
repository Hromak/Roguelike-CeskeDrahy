import Phaser from 'phaser';
import type { Text } from '../core/types';
import { loadSettings, saveSettings, type Settings } from '../core/settings';

export const FONT = 'Arial, Helvetica, sans-serif';
export const LED_FONT = '"Courier New", Courier, monospace';
export const W = 960;
export const H = 540;

export function t(cs: string, en: string): Text {
  return { cs, en };
}

// ---- settings in the Phaser registry ---------------------------------------------------------

export function getSettings(scene: Phaser.Scene): Settings {
  let s = scene.registry.get('settings') as Settings | undefined;
  if (!s) {
    s = loadSettings();
    scene.registry.set('settings', s);
  }
  return s;
}

export function updateSettings(scene: Phaser.Scene, patch: Partial<Settings>): Settings {
  const s = { ...getSettings(scene), ...patch };
  if (s.adult === false) s.familyMode = true;
  scene.registry.set('settings', s);
  saveSettings(s);
  return s;
}

// ---- bilingual text -------------------------------------------------------------------------

export interface BiOptions {
  csSize?: number;
  enSize?: number;
  color?: string;
  enColor?: string;
  width?: number;
  align?: 'center' | 'left';
  bold?: boolean;
}

/** Czech line with the English subtitle underneath. */
export class BiText extends Phaser.GameObjects.Container {
  private readonly cs: Phaser.GameObjects.Text;
  private readonly en: Phaser.GameObjects.Text;
  private readonly center: boolean;

  constructor(scene: Phaser.Scene, x: number, y: number, text: Text, o: BiOptions = {}) {
    super(scene, x, y);
    this.center = (o.align ?? 'center') === 'center';
    const wrap = o.width ? { width: o.width } : undefined;
    this.cs = scene.add.text(0, 0, text.cs, {
      fontFamily: FONT,
      fontSize: `${o.csSize ?? 20}px`,
      color: o.color ?? '#ffffff',
      fontStyle: o.bold === false ? 'normal' : 'bold',
      wordWrap: wrap,
      align: this.center ? 'center' : 'left',
    });
    this.en = scene.add.text(0, 0, text.en, {
      fontFamily: FONT,
      fontSize: `${o.enSize ?? 13}px`,
      color: o.enColor ?? '#aab7c9',
      fontStyle: 'italic',
      wordWrap: wrap,
      align: this.center ? 'center' : 'left',
    });
    const ox = this.center ? 0.5 : 0;
    this.cs.setOrigin(ox, 0);
    this.en.setOrigin(ox, 0);
    this.add([this.cs, this.en]);
    this.layoutLines();
    scene.add.existing(this);
  }

  private layoutLines(): void {
    this.en.y = this.cs.height + 2;
  }

  setBi(text: Text): this {
    this.cs.setText(text.cs);
    this.en.setText(text.en);
    this.layoutLines();
    return this;
  }

  setColors(cs: string, en?: string): this {
    this.cs.setColor(cs);
    if (en) this.en.setColor(en);
    return this;
  }

  get totalHeight(): number {
    return this.cs.height + 2 + this.en.height;
  }
}

// ---- keyboard / mouse menu ------------------------------------------------------------------

export interface MenuItem {
  label: Text | (() => Text);
  action: () => void;
  disabled?: boolean | (() => boolean);
}

export class MenuList {
  private index = 0;
  private readonly rows: Array<{ bg: Phaser.GameObjects.Rectangle; text: BiText; item: MenuItem }> =
    [];
  private readonly offs: Array<() => void> = [];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    items: MenuItem[],
    o: { width?: number; rowH?: number } = {},
  ) {
    const w = o.width ?? 380;
    const rowH = o.rowH ?? 58;
    items.forEach((item, i) => {
      const bg = scene.add
        .rectangle(x, y + i * (rowH + 8), w, rowH, 0x1b3a6b)
        .setStrokeStyle(2, 0x6f93c4)
        .setInteractive({ useHandCursor: true });
      const text = new BiText(scene, x, y + i * (rowH + 8) - rowH / 2 + 8, this.labelOf(item), {
        csSize: 20,
        enSize: 12,
      });
      bg.on('pointerover', () => this.select(i));
      bg.on('pointerdown', () => this.activate(i));
      this.rows.push({ bg, text, item });
    });
    const kb = scene.input.keyboard;
    if (kb) {
      const bind = (ev: string, fn: () => void) => {
        kb.on(ev, fn);
        this.offs.push(() => kb.off(ev, fn));
      };
      bind('keydown-UP', () => this.move(-1));
      bind('keydown-W', () => this.move(-1));
      bind('keydown-DOWN', () => this.move(1));
      bind('keydown-S', () => this.move(1));
      bind('keydown-ENTER', () => this.activate(this.index));
      bind('keydown-SPACE', () => this.activate(this.index));
    }
    scene.events.once('shutdown', () => this.destroy());
    this.refresh();
  }

  private labelOf(item: MenuItem): Text {
    return typeof item.label === 'function' ? item.label() : item.label;
  }

  private isDisabled(item: MenuItem): boolean {
    return typeof item.disabled === 'function' ? item.disabled() : !!item.disabled;
  }

  private move(d: number): void {
    this.select((this.index + d + this.rows.length) % this.rows.length);
  }

  private select(i: number): void {
    this.index = i;
    this.refresh();
  }

  private activate(i: number): void {
    const row = this.rows[i];
    if (!row || this.isDisabled(row.item)) return;
    this.index = i;
    row.item.action();
    if (row.bg.active) this.refresh();
  }

  refresh(): void {
    this.rows.forEach((row, i) => {
      const dis = this.isDisabled(row.item);
      row.text.setBi(this.labelOf(row.item));
      row.bg.setFillStyle(i === this.index ? 0xd7263d : 0x1b3a6b);
      row.text.setAlpha(dis ? 0.45 : 1);
    });
  }

  destroy(): void {
    this.offs.forEach((f) => f());
    this.offs.length = 0;
  }
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number): void {
  scene.add.rectangle(x, y, w, h, 0x0b1020, 0.92).setStrokeStyle(3, 0x6f93c4);
}
