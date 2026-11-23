import Phaser from 'phaser';
import { BRAWL_STAMINA_PER_ROUND, Brawl, brawlReward, brawlRounds } from '../core/brawl';
import type { GameState } from '../core/gameState';
import { Rng, subSeed } from '../core/rng';
import { sfx } from '../ui/audio';
import { BiText, FONT, H, W, panel, t } from '../ui/widgets';
import type { GameScene } from './GameScene';

export interface BrawlData {
  incidentUid?: number;
}

const BAR_X = 160;
const BAR_W = 640;
const BAR_Y = 300;

/** Aisle brawl: press Space while the marker is inside the green zone. */
export class BrawlScene extends Phaser.Scene {
  private brawl!: Brawl;
  private state!: GameState;
  private dataIn: BrawlData = {};
  private gfx!: Phaser.GameObjects.Graphics;
  private info!: Phaser.GameObjects.Text;
  private flash!: BiText;
  private me!: Phaser.GameObjects.Image;
  private foe!: Phaser.GameObjects.Image;
  private done = false;

  constructor() {
    super('Brawl');
  }

  init(data: BrawlData): void {
    this.dataIn = data;
    this.done = false;
  }

  create(): void {
    this.state = this.registry.get('state') as GameState;
    const rng = new Rng(
      subSeed(
        this.state.seed,
        0xb000 +
          this.state.stats.brawlsWon * 7 +
          this.state.stats.brawlsLost * 13 +
          Math.floor(this.state.runTime),
      ),
    );
    this.brawl = new Brawl(
      {
        rounds: brawlRounds(this.state.segment),
        stamina: this.state.stamina,
        mods: this.state.mods,
      },
      () => rng.next(),
    );
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75);
    panel(this, W / 2, 260, 860, 420);
    new BiText(this, W / 2, 70, t('RVAČKA V ULIČCE', 'AISLE BRAWL'), {
      csSize: 32,
      enSize: 15,
      color: '#ff5252',
    });
    new BiText(
      this,
      W / 2,
      130,
      t(
        'Stiskni MEZERNÍK, když je značka v zelené zóně!',
        'Press SPACE while the marker is in the green zone!',
      ),
      { csSize: 17, enSize: 12 },
    );
    this.me = this.add.image(220, 240, 'player').setScale(3);
    this.foe = this.add.image(740, 240, 'passenger2').setScale(3).setFlipX(true);
    this.gfx = this.add.graphics();
    this.info = this.add
      .text(W / 2, 360, '', {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5, 0);
    this.flash = new BiText(this, W / 2, 410, t('', ''), {
      csSize: 22,
      enSize: 13,
      color: '#ffe082',
    });

    this.input.keyboard?.on('keydown-SPACE', () => this.hit());
    this.input.on('pointerdown', () => this.hit());
    this.events.once('shutdown', () => this.input.keyboard?.removeAllListeners('keydown-SPACE'));
    this.draw();
  }

  update(_t: number, delta: number): void {
    if (this.done) return;
    const r = this.brawl.update(Math.min(delta, 50) / 1000);
    if (r) this.after(r);
    this.draw();
  }

  private hit(): void {
    if (this.done) return;
    const r = this.brawl.press();
    if (r) this.after(r);
    this.draw();
  }

  private after(r: 'hit' | 'miss'): void {
    this.state.addStamina(-BRAWL_STAMINA_PER_ROUND);
    if (r === 'hit') {
      sfx.hit(this);
      this.flash.setBi(t('ÚDER!', 'HIT!')).setColors('#69f0ae');
      this.tweens.add({ targets: this.foe, x: this.foe.x + 24, yoyo: true, duration: 80 });
    } else {
      sfx.bad(this);
      this.flash.setBi(t('Vedle!', 'Miss!')).setColors('#ff8a80');
      this.tweens.add({ targets: this.me, x: this.me.x - 18, yoyo: true, duration: 80 });
    }
    if (this.brawl.over) this.finish();
  }

  private draw(): void {
    const b = this.brawl;
    const g = this.gfx;
    g.clear();
    g.fillStyle(0x222b3a, 1);
    g.fillRect(BAR_X, BAR_Y, BAR_W, 36);
    g.fillStyle(0x2ecc71, 1);
    g.fillRect(BAR_X + (b.zoneCenter - b.zoneWidth / 2) * BAR_W, BAR_Y, b.zoneWidth * BAR_W, 36);
    g.fillStyle(0xffffff, 1);
    g.fillRect(BAR_X + b.marker * BAR_W - 3, BAR_Y - 8, 6, 52);
    g.lineStyle(2, 0x6f93c4, 1);
    g.strokeRect(BAR_X, BAR_Y, BAR_W, 36);
    // stun meter of the troublemaker
    g.fillStyle(0x000000, 0.7);
    g.fillRect(560, 170, 200, 10);
    g.fillStyle(0xffd54f, 1);
    g.fillRect(562, 172, 196 * Math.min(1, b.stun / b.toughness), 6);
    g.lineStyle(1, 0xffffff, 0.7);
    g.strokeRect(560, 170, 200, 10);
    const pips = b.results.map((r) => (r === 'hit' ? '●' : '○')).join(' ');
    this.info.setText(
      `Kolo ${Math.min(b.round + 1, b.rounds)} / ${b.rounds}   ${pips}\nOmráčení / Stun ${b.stun.toFixed(2)} / ${b.toughness.toFixed(2)}`,
    );
  }

  private finish(): void {
    this.done = true;
    const won = this.brawl.won;
    const reward = brawlReward(won);
    this.state.addChaos(reward.chaos);
    this.state.addSanity(reward.sanity);
    if (won) this.state.stats.brawlsWon++;
    else this.state.stats.brawlsLost++;
    this.flash
      .setBi(
        won
          ? t('Vítězství! Výtržník je v klidu.', 'Victory! The troublemaker is subdued.')
          : t(
              'Prohra… Dnes ses neukázal v nejlepším světle.',
              'Defeat… You did not show your best side today.',
            ),
      )
      .setColors(won ? '#69f0ae' : '#ff8a80');
    if (won) sfx.good(this);
    else sfx.bad(this);
    this.time.delayedCall(1500, () => {
      this.scene.stop();
      (this.scene.get('Game') as GameScene).afterBrawl(won, this.dataIn.incidentUid);
    });
  }
}
