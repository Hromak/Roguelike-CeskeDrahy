import Phaser from 'phaser';
import { DialogueSession, type Choice, type ChoiceOutcome } from '../core/dialogue';
import type { GameState } from '../core/gameState';
import { npcDef } from '../core/romance';
import type { Effects, NpcId, Style } from '../core/types';
import { sfx } from '../ui/audio';
import { BiText, FONT, H, W, panel, t } from '../ui/widgets';
import type { GameScene } from './GameScene';

export interface DialogueData {
  startId: string;
  anger?: number;
  npc?: NpcId;
  /** Passenger incident being handled (if any). */
  incidentUid?: number;
}

export interface DialogueResult {
  brawl: boolean;
  solved: boolean;
}

const STYLE_TAG: Record<Style, { text: string; color: string }> = {
  official: { text: 'Úřední / Official', color: '#90caf9' },
  sarcastic: { text: 'Sarkasmus / Sarcasm', color: '#ffcc80' },
  empathetic: { text: 'Empatie / Empathy', color: '#f48fb1' },
};

/** What a choice did, as a short line of chips shown after picking. */
export function describeEffects(e: Effects, npc?: NpcId): string {
  const parts: string[] = [];
  const num = (label: string, v: number | undefined) => {
    if (v) parts.push(`${label} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}`);
  };
  num('Chaos', e.chaos);
  num('Nervy', e.sanity);
  num('Výdrž', e.stamina);
  num('Hněv', e.anger);
  if (e.affection) {
    const name = npcDef(e.affection.npc).name;
    parts.push(`♥ ${name} ${e.affection.amount > 0 ? '+' : '−'}`);
  }
  if (e.solvesQuest && npc) parts.push('★ Problém vyřešen');
  if (e.brawl) parts.push('⚔ Rvačka!');
  return parts.join('   ·   ');
}

export class DialogueScene extends Phaser.Scene {
  private session!: DialogueSession;
  private data0!: DialogueData;
  private layer!: Phaser.GameObjects.Container;
  private busy = false;
  private anger!: Phaser.GameObjects.Graphics;
  private chips?: Phaser.GameObjects.Text;
  private result: DialogueResult = { brawl: false, solved: false };

  constructor() {
    super('Dialogue');
  }

  init(data: DialogueData): void {
    this.data0 = data;
    this.busy = false;
    this.result = { brawl: false, solved: false };
  }

  create(): void {
    const state = this.registry.get('state') as GameState;
    this.session = new DialogueSession(state.nodes, this.data0.startId, state, {
      anger: this.data0.anger,
      npc: this.data0.npc,
    });
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6);
    panel(this, W / 2, 245, 920, 440);
    this.anger = this.add.graphics();
    this.layer = this.add.container(0, 0);
    this.render();

    const kb = this.input.keyboard;
    ['ONE', 'TWO', 'THREE'].forEach((k, i) => kb?.on(`keydown-${k}`, () => this.pick(i)));
    this.events.once('shutdown', () => {
      ['ONE', 'TWO', 'THREE'].forEach((k) => kb?.removeAllListeners(`keydown-${k}`));
    });
  }

  private render(): void {
    const state = this.registry.get('state') as GameState;
    this.layer.removeAll(true);
    const node = this.session.node;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.layer.add(o);
      return o;
    };

    let title = node.speaker;
    if (this.data0.npc) {
      const d = npcDef(this.data0.npc);
      title = `${d.name} – ${d.role.cs} / ${d.role.en}   ♥ ${Math.round(state.romance.affection[d.id])}`;
    }
    add(
      this.add.text(52, 52, title, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#ffb000',
        fontStyle: 'bold',
      }),
    );
    add(
      new BiText(this, 52, 82, node.line, {
        csSize: 20,
        enSize: 14,
        width: 850,
        align: 'left',
        bold: false,
      }),
    );
    this.drawAnger();

    node.choices.forEach((c, i) => {
      const y = 262 + i * 66;
      const bg = add(
        this.add
          .rectangle(W / 2, y, 880, 58, 0x1b3a6b)
          .setStrokeStyle(2, 0x6f93c4)
          .setInteractive({ useHandCursor: true }),
      );
      bg.on('pointerover', () => bg.setFillStyle(0xd7263d));
      bg.on('pointerout', () => bg.setFillStyle(0x1b3a6b));
      bg.on('pointerdown', () => this.pick(i));
      add(
        new BiText(this, 70, y - 24, t(`[${i + 1}] ${c.text.cs}`, c.text.en), {
          csSize: 15,
          enSize: 11,
          width: 640,
          align: 'left',
          bold: false,
        }),
      );
      const tag = STYLE_TAG[c.style];
      add(
        this.add
          .text(W - 66, y, tag.text, {
            fontFamily: FONT,
            fontSize: '12px',
            color: tag.color,
            fontStyle: 'bold',
          })
          .setOrigin(1, 0.5),
      );
    });
  }

  private drawAnger(): void {
    const g = this.anger;
    g.clear();
    if (this.data0.npc) return;
    const x = W - 270;
    g.fillStyle(0x000000, 0.7);
    g.fillRect(x, 54, 200, 10);
    g.fillStyle(this.session.anger > 70 ? 0xd7263d : 0xf5a623, 1);
    g.fillRect(x + 2, 56, (196 * this.session.anger) / 100, 6);
    g.lineStyle(1, 0xffffff, 0.7);
    g.strokeRect(x, 54, 200, 10);
  }

  private pick(i: number): void {
    const choice = this.session.node.choices[i];
    if (this.busy || !choice) return;
    this.busy = true;
    sfx.blip(this);
    const outcome = this.session.choose(i);
    this.drawAnger();
    this.showChips(choice, outcome);
    this.time.delayedCall(950, () => (outcome.ended ? this.finish(outcome) : this.next()));
  }

  private showChips(choice: Choice, outcome: ChoiceOutcome): void {
    const text = describeEffects(choice.effects, this.data0.npc);
    const extra = outcome.brawl && !choice.effects.brawl ? '   ·   ⚔ Rozzuřil(a) se – rvačka!' : '';
    this.chips = this.add
      .text(W / 2, 450, text + extra, {
        fontFamily: FONT,
        fontSize: '15px',
        color: '#ffe082',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
  }

  private next(): void {
    this.busy = false;
    this.chips?.destroy();
    this.render();
  }

  private finish(outcome: ChoiceOutcome): void {
    this.result = { brawl: outcome.brawl, solved: this.result.solved || outcome.solved };
    this.scene.stop();
    (this.scene.get('Game') as GameScene).afterDialogue(this.data0, this.result);
  }
}
