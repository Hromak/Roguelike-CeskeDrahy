import Phaser from 'phaser';
import { loadBest } from '../core/settings';
import { randomSeed } from '../core/rng';
import { sfx } from '../ui/audio';
import { generateTextures } from '../ui/textures';
import { BiText, H, MenuList, W, getSettings, panel, t, updateSettings } from '../ui/widgets';

function backdrop(scene: Phaser.Scene): void {
  scene.cameras.main.setBackgroundColor('#0b1020');
  const g = scene.add.graphics();
  g.fillStyle(0x16294d, 1);
  g.fillRect(0, 380, W, 160);
  g.fillStyle(0x34557f, 1);
  g.fillRect(0, 400, W, 6);
  // stylised ČD express silhouette
  g.fillStyle(0xf2f4f7, 1);
  g.fillRect(60, 420, 840, 56);
  g.fillStyle(0x1b3a6b, 1);
  g.fillRect(60, 452, 840, 12);
  g.fillStyle(0xd7263d, 1);
  g.fillRect(60, 446, 840, 4);
  g.fillStyle(0x7cc4ff, 1);
  for (let x = 90; x < 860; x += 70) g.fillRect(x, 430, 44, 14);
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create(): void {
    generateTextures(this);
    const s = getSettings(this);
    this.scene.start(s.adult === null ? 'AgeGate' : 'Menu');
  }
}

export class AgeGateScene extends Phaser.Scene {
  constructor() {
    super('AgeGate');
  }
  create(): void {
    backdrop(this);
    new BiText(
      this,
      W / 2,
      60,
      t('Vlakvedoucí: Olomouc → Praha', 'Head Conductor: Olomouc → Prague'),
      {
        csSize: 34,
        enSize: 16,
      },
    );
    new BiText(
      this,
      W / 2,
      150,
      t(
        'Hra obsahuje dospělý humor a temnou satiru (narážky, nic explicitního).',
        'The game contains adult humour and dark satire (innuendo, nothing explicit).',
      ),
      { csSize: 18, enSize: 13, width: 700 },
    );
    new BiText(this, W / 2, 215, t('Je ti 18+?', 'Are you 18+?'), { csSize: 30, enSize: 16 });
    new MenuList(
      this,
      W / 2,
      320,
      [
        {
          label: t('Ano, je mi 18+', 'Yes, I am 18+'),
          action: () => {
            updateSettings(this, { adult: true });
            this.scene.start('Menu');
          },
        },
        {
          label: t('Ne – rodinný režim', 'No – Family mode'),
          action: () => {
            updateSettings(this, { adult: false, familyMode: true });
            this.scene.start('FamilyNotice');
          },
        },
      ],
      { rowH: 56 },
    );
  }
}

export class FamilyNoticeScene extends Phaser.Scene {
  constructor() {
    super('FamilyNotice');
  }
  create(): void {
    backdrop(this);
    new BiText(this, W / 2, 130, t('Rodinný režim zapnut', 'Family mode enabled'), {
      csSize: 32,
      enSize: 16,
    });
    new BiText(
      this,
      W / 2,
      210,
      t(
        'Veškerý dospělý obsah je skrytý. Hru lze dokončit celou, včetně pravého konce.',
        'All mature content is hidden. The whole game, including the true ending, is still completable.',
      ),
      { csSize: 18, enSize: 13, width: 700 },
    );
    new MenuList(this, W / 2, 340, [
      { label: t('Pokračovat', 'Continue'), action: () => this.scene.start('Menu') },
    ]);
  }
}

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }
  create(): void {
    backdrop(this);
    new BiText(this, W / 2, 40, t('VLAKVEDOUCÍ', 'HEAD CONDUCTOR'), { csSize: 50, enSize: 16 });
    new BiText(
      this,
      W / 2,
      118,
      t('Olomouc hl.n. → Praha hl.n.', 'Olomouc → Prague, an express roguelike'),
      {
        csSize: 20,
        enSize: 13,
        color: '#ffb000',
      },
    );
    new MenuList(
      this,
      W / 2,
      230,
      [
        { label: t('Nový běh', 'New run'), action: () => this.startRun() },
        { label: t('Nastavení', 'Settings'), action: () => this.scene.start('Settings') },
        { label: t('Nejlepší běh', 'Best run'), action: () => this.scene.start('Best') },
      ],
      { rowH: 50 },
    );
    new BiText(
      this,
      W / 2,
      H - 40,
      t(
        'WASD/šipky pohyb · Shift běh · E interakce · M mapa · Esc pauza',
        'WASD/arrows move · Shift sprint · E interact · M map · Esc pause',
      ),
      { csSize: 13, enSize: 11, color: '#cfd8dc' },
    );
  }

  private startRun(): void {
    sfx.blip(this);
    const param = new URLSearchParams(globalThis.location?.search ?? '').get('seed');
    const parsed = param ? Number.parseInt(param, 10) : NaN;
    const seed = Number.isFinite(parsed) ? parsed >>> 0 : randomSeed();
    this.scene.start('Game', { seed });
  }
}

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }
  create(): void {
    backdrop(this);
    new BiText(this, W / 2, 40, t('Nastavení', 'Settings'), { csSize: 36, enSize: 16 });
    const locked = () => getSettings(this).adult === false;
    new MenuList(
      this,
      W / 2,
      190,
      [
        {
          label: () => {
            const s = getSettings(this);
            return t(
              `Rodinný režim: ${s.familyMode ? 'ZAP' : 'VYP'}${locked() ? ' (zamčeno)' : ''}`,
              `Family mode: ${s.familyMode ? 'ON' : 'OFF'}${locked() ? ' (locked)' : ''}`,
            );
          },
          disabled: locked,
          action: () => updateSettings(this, { familyMode: !getSettings(this).familyMode }),
        },
        {
          label: () => {
            const v = Math.round(getSettings(this).volume * 100);
            return t(`Hlasitost: ${v} % (klik = +25)`, `Volume: ${v}% (click = +25)`);
          },
          action: () => {
            const v = getSettings(this).volume;
            updateSettings(this, { volume: v >= 1 ? 0 : Math.min(1, v + 0.25) });
            sfx.blip(this);
          },
        },
        {
          label: t('Znovu ověřit věk', 'Re-answer age check'),
          action: () => this.scene.start('AgeGate'),
        },
        { label: t('Zpět', 'Back'), action: () => this.scene.start('Menu') },
      ],
      { rowH: 50 },
    );
  }
}

export class BestScene extends Phaser.Scene {
  constructor() {
    super('Best');
  }
  create(): void {
    backdrop(this);
    panel(this, W / 2, 230, 620, 320);
    new BiText(this, W / 2, 90, t('Nejlepší běh', 'Best run'), { csSize: 34, enSize: 16 });
    const b = loadBest();
    const body = b
      ? t(
          `Skóre: ${b.score}\nStanice: ${b.stationsReached}\nKonec: ${b.ending}\nSeed: ${b.seed}`,
          `Score: ${b.score}\nStations: ${b.stationsReached}\nEnding: ${b.ending}\nSeed: ${b.seed}`,
        )
      : t('Zatím žádný dokončený běh.', 'No finished run yet.');
    new BiText(this, W / 2, 170, body, { csSize: 22, enSize: 14, width: 560 });
    new MenuList(
      this,
      W / 2,
      420,
      [{ label: t('Zpět', 'Back'), action: () => this.scene.start('Menu') }],
      {
        rowH: 48,
      },
    );
  }
}
