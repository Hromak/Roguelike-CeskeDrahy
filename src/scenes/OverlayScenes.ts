import Phaser from 'phaser';
import { computeScore, type GameState } from '../core/gameState';
import type { PerkDef } from '../core/perks';
import { npcDef } from '../core/romance';
import { saveBestIfBetter } from '../core/settings';
import { sfx } from '../ui/audio';
import { BiText, FONT, H, MenuList, W, getSettings, panel, t, updateSettings } from '../ui/widgets';
import type { GameScene } from './GameScene';

function dim(scene: Phaser.Scene): void {
  scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7);
}

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }
  create(): void {
    const state = this.registry.get('state') as GameState;
    dim(this);
    panel(this, W / 2, H / 2, 560, 400);
    new BiText(this, W / 2, 90, t('Pauza', 'Paused'), { csSize: 36, enSize: 16 });
    this.add
      .text(W / 2, 170, `Seed: ${state.seed}`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '24px',
        color: '#ffb000',
      })
      .setOrigin(0.5);
    new BiText(
      this,
      W / 2,
      205,
      t(
        `Rodinný režim: ${state.familyMode ? 'zapnut' : 'vypnut'} (platí od dalšího běhu)`,
        `Family mode: ${state.familyMode ? 'on' : 'off'} (applies from the next run)`,
      ),
      { csSize: 14, enSize: 11, color: '#cfd8dc' },
    );
    const resume = () => {
      this.scene.stop();
      (this.scene.get('Game') as GameScene).closeOverlay();
    };
    new MenuList(
      this,
      W / 2,
      290,
      [
        { label: t('Pokračovat', 'Resume'), action: resume },
        {
          label: () => {
            const v = Math.round(getSettings(this).volume * 100);
            return t(`Hlasitost: ${v} %`, `Volume: ${v}%`);
          },
          action: () => {
            const v = getSettings(this).volume;
            updateSettings(this, { volume: v >= 1 ? 0 : Math.min(1, v + 0.25) });
            sfx.blip(this);
          },
        },
        {
          label: t('Vzdát běh a do menu', 'Abandon run to menu'),
          action: () => {
            this.scene.stop('Game');
            this.scene.start('Menu');
          },
        },
      ],
      { rowH: 46 },
    );
    this.input.keyboard?.once('keydown-ESC', resume);
  }
}

export class PerkScene extends Phaser.Scene {
  constructor() {
    super('Perk');
  }
  create(): void {
    const state = this.registry.get('state') as GameState;
    dim(this);
    new BiText(
      this,
      W / 2,
      28,
      t(`Stanice ${state.nextStationName}`, `Station ${state.nextStationName}`),
      {
        csSize: 30,
        enSize: 14,
        color: '#ffb000',
      },
    );
    new BiText(
      this,
      W / 2,
      90,
      t(
        `Zpoždění +${state.delayMin} min. Vyber si jednu výbavu.`,
        `Delay +${state.delayMin} min. Pick one perk.`,
      ),
      { csSize: 18, enSize: 13 },
    );
    const offers = state.offerPerks();
    const pick = (p: PerkDef) => {
      sfx.good(this);
      state.pickPerk(p.id);
      state.depart();
      this.scene.stop();
      (this.scene.get('Game') as GameScene).closeOverlay();
    };
    offers.forEach((p, i) => {
      const x = W / 2 + (i - 1) * 300;
      const owned = state.perks.filter((id) => id === p.id).length;
      const card = this.add
        .rectangle(x, 300, 270, 280, 0x1b3a6b)
        .setStrokeStyle(3, 0x6f93c4)
        .setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setFillStyle(0xd7263d));
      card.on('pointerout', () => card.setFillStyle(0x1b3a6b));
      card.on('pointerdown', () => pick(p));
      this.add
        .text(x, 200, p.icon, {
          fontFamily: FONT,
          fontSize: '56px',
          color: '#ffb000',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      new BiText(this, x, 250, p.name, { csSize: 19, enSize: 12, width: 240 });
      new BiText(this, x, 330, p.desc, { csSize: 16, enSize: 12, width: 240, color: '#e0e0e0' });
      this.add
        .text(x, 420, `[${i + 1}]${owned > 0 ? `  (máš ×${owned})` : ''}`, {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      this.input.keyboard?.once(`keydown-${['ONE', 'TWO', 'THREE'][i]}`, () => pick(p));
    });
  }
}

export interface EndData {
  state: GameState;
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }
  create(data: EndData): void {
    const s = data.state;
    this.cameras.main.setBackgroundColor('#0b1020');
    const won = s.status === 'won';
    const trueEnding = won && s.trueEnding;
    const title = trueEnding
      ? t('PRAVÝ KONEC', 'TRUE ENDING')
      : won
        ? t('DOJELI JSTE!', 'YOU MADE IT!')
        : s.lossReason === 'chaos'
          ? t('CHAOS VE VLAKU', 'TRAIN CHAOS')
          : t('NERVY NA KUSY', 'NERVES SHOT');
    const partner = s.romance.chosen ? npcDef(s.romance.chosen).name : '';
    const blurb = trueEnding
      ? t(
          `Praha hl.n. – a ty nejedeš domů sám. ${partner} jde s tebou. Zpoždění bylo vlastně osud.`,
          `Praha hl.n. – and you are not going home alone. ${partner} is coming with you. The delay was destiny after all.`,
        )
      : won
        ? t(
            'Praha hl.n. Zpoždění je „v toleranci“. Dnes ses nezbláznil.',
            'Praha hl.n. The delay is “within tolerance”. You kept your sanity today.',
          )
        : s.lossReason === 'chaos'
          ? t(
              'Vlak byl odstaven na vedlejší kolej. Dispečink to „řeší“.',
              'The train was shunted onto a siding. Dispatch is “handling it”.',
            )
          : t(
              'Odcházíš na „krátkou pracovní neschopnost“. Vlak jede dál bez tebe.',
              'You leave for “a short sick leave”. The train goes on without you.',
            );
    const score = computeScore(s, trueEnding);
    const stations = won ? s.route.length : s.segment;
    const record = saveBestIfBetter({
      score,
      stationsReached: stations,
      seed: s.seed,
      ending: title.cs,
    });
    new BiText(this, W / 2, 40, title, {
      csSize: 46,
      enSize: 18,
      color: won ? '#ffb000' : '#ff5252',
    });
    new BiText(this, W / 2, 130, blurb, { csSize: 18, enSize: 13, width: 720 });
    const stats = t(
      `Skóre: ${score}${record ? '  (nový rekord!)' : ''}\nStanice: ${stations}/${s.route.length}   Vyřešeno incidentů: ${s.stats.incidentsResolved}\nVýhry v rvačkách: ${s.stats.brawlsWon}   Tajné události: ${s.stats.secretsFound}\nSeed: ${s.seed}`,
      `Score: ${score}${record ? '  (new record!)' : ''}\nStations: ${stations}/${s.route.length}   Incidents resolved: ${s.stats.incidentsResolved}\nBrawls won: ${s.stats.brawlsWon}   Secret events: ${s.stats.secretsFound}\nSeed: ${s.seed}`,
    );
    new BiText(this, W / 2, 215, stats, { csSize: 18, enSize: 12, width: 760 });
    new MenuList(
      this,
      W / 2,
      410,
      [
        {
          label: t('Nový běh', 'New run'),
          action: () => this.scene.start('Game', { seed: Math.floor(Math.random() * 0xffffffff) }),
        },
        {
          label: t('Stejný seed znovu', 'Same seed again'),
          action: () => this.scene.start('Game', { seed: s.seed }),
        },
        { label: t('Menu', 'Menu'), action: () => this.scene.start('Menu') },
      ],
      { rowH: 44 },
    );
  }
}
