import Phaser from 'phaser';
import { BrawlScene } from './scenes/BrawlScene';
import { DialogueScene } from './scenes/DialogueScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import {
  AgeGateScene,
  BestScene,
  BootScene,
  FamilyNoticeScene,
  MenuScene,
  SettingsScene,
} from './scenes/MenuScenes';
import { EndScene, PauseScene, PerkScene } from './scenes/OverlayScenes';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#0b1020',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [
    BootScene,
    AgeGateScene,
    FamilyNoticeScene,
    MenuScene,
    SettingsScene,
    BestScene,
    GameScene,
    HudScene,
    DialogueScene,
    BrawlScene,
    PauseScene,
    PerkScene,
    EndScene,
  ],
});

// Exposed for the Playwright smoke test and debugging.
(globalThis as unknown as { __game: Phaser.Game }).__game = game;
