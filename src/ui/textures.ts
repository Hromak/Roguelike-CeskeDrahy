import Phaser from 'phaser';
import { TILE } from '../core/trainGenerator';

/** ČD-ish palette. */
export const COL = {
  blue: 0x1b3a6b,
  blueMid: 0x3d5f8f,
  blueLight: 0x6f93c4,
  white: 0xf2f4f7,
  grey: 0x9aa5b1,
  greyDark: 0x4b5563,
  red: 0xd7263d,
  amber: 0xffb000,
  skin: 0xf1c27d,
  wood: 0xb08968,
  steel: 0xcfd8dc,
};

type G = Phaser.GameObjects.Graphics;
const r = (g: G, color: number, x: number, y: number, w: number, h: number) => {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
};

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function person(g: G, shirt: number, hair: number, accent: number, female = false): void {
  r(g, 0x000000, 5, 21, 14, 2); // shadow
  if (female) {
    r(g, hair, 6, 3, 12, 10); // long hair behind the head and shoulders
    r(g, shirt, 7, 10, 10, 8); // narrower torso
    r(g, accent, 5, 17, 14, 5); // skirt / dress
    r(g, COL.skin, 8, 22, 3, 2); // bare legs
    r(g, COL.skin, 13, 22, 3, 2);
  } else {
    r(g, shirt, 6, 10, 12, 11); // broad torso
    r(g, accent, 6, 17, 12, 2); // belt / stripe
    r(g, 0x2b2b3a, 7, 20, 4, 4); // trousers
    r(g, 0x2b2b3a, 13, 20, 4, 4);
  }
  r(g, COL.skin, 8, 3, 8, 7); // head
  r(g, hair, 8, 1, 8, 3);
  if (female) {
    r(g, hair, 7, 3, 1, 8); // side locks
    r(g, hair, 16, 3, 1, 8);
    r(g, 0xd7263d, 11, 8, 2, 1); // lips
  } else {
    r(g, hair, 8, 3, 1, 2); // short sideburns
    r(g, hair, 15, 3, 1, 2);
  }
  r(g, 0x222222, 10, 6, 1, 1); // eyes
  r(g, 0x222222, 13, 6, 1, 1);
  r(g, COL.skin, 4, 11, 2, 6); // arms
  r(g, COL.skin, 18, 11, 2, 6);
}

export function generateTextures(scene: Phaser.Scene): void {
  make(scene, 'floor', TILE, TILE, (g) => {
    r(g, 0x5a7ca6, 0, 0, TILE, TILE);
    r(g, 0x54759f, 0, 0, 16, 16);
    r(g, 0x54759f, 16, 16, 16, 16);
    r(g, 0x4a6a93, 0, 31, TILE, 1);
  });
  make(scene, 'aisle', TILE, TILE, (g) => {
    r(g, 0x34557f, 0, 0, TILE, TILE);
    r(g, 0x3d5f8f, 0, 6, TILE, 20);
    r(g, COL.red, 0, 14, 12, 2);
    r(g, COL.red, 20, 14, 12, 2);
  });
  make(scene, 'wall', TILE, TILE, (g) => {
    r(g, COL.grey, 0, 0, TILE, TILE);
    r(g, COL.white, 0, 0, TILE, 4);
    r(g, COL.greyDark, 0, 28, TILE, 4);
  });
  make(scene, 'wall_win', TILE, TILE, (g) => {
    r(g, COL.white, 0, 0, TILE, TILE);
    r(g, 0x7cc4ff, 3, 4, 26, 18);
    r(g, 0xd9f0ff, 3, 4, 26, 5);
    r(g, 0x6aa84f, 3, 18, 26, 4);
    r(g, COL.greyDark, 15, 4, 2, 18);
    r(g, COL.blue, 0, 26, TILE, 6);
  });
  make(scene, 'seat', TILE, TILE, (g) => {
    r(g, 0x5a7ca6, 0, 0, TILE, TILE);
    r(g, COL.blue, 3, 4, 26, 24);
    r(g, COL.blueMid, 5, 6, 22, 14);
    r(g, COL.red, 3, 4, 26, 3);
    r(g, COL.greyDark, 3, 26, 26, 2);
  });
  make(scene, 'table', TILE, TILE, (g) => {
    r(g, 0x5a7ca6, 0, 0, TILE, TILE);
    r(g, COL.wood, 1, 5, 30, 22);
    r(g, 0x8d6e4f, 1, 25, 30, 2);
    r(g, COL.white, 9, 11, 6, 6); // plate
  });
  make(scene, 'counter', TILE, TILE, (g) => {
    r(g, 0x5a7ca6, 0, 0, TILE, TILE);
    r(g, COL.steel, 0, 2, TILE, 28);
    r(g, COL.red, 0, 2, TILE, 4);
    r(g, COL.greyDark, 0, 28, TILE, 2);
    r(g, COL.greyDark, 6, 12, 8, 8);
  });
  make(scene, 'door', TILE, TILE, (g) => {
    r(g, COL.greyDark, 0, 0, TILE, TILE);
    r(g, COL.steel, 1, 0, 14, TILE);
    r(g, COL.steel, 17, 0, 14, TILE);
    r(g, COL.red, 14, 0, 4, TILE);
  });
  make(scene, 'door_open', TILE, TILE, (g) => {
    r(g, 0x34557f, 0, 0, TILE, TILE);
    r(g, COL.steel, 0, 0, 3, TILE);
    r(g, COL.steel, 29, 0, 3, TILE);
  });
  make(scene, 'toilet_door', TILE, TILE, (g) => {
    r(g, COL.grey, 0, 0, TILE, TILE);
    r(g, COL.white, 4, 2, 24, 28);
    r(g, COL.blue, 8, 6, 16, 8);
    r(g, COL.white, 11, 8, 3, 4);
    r(g, COL.white, 17, 8, 3, 4);
    r(g, COL.greyDark, 22, 20, 3, 3);
  });
  make(scene, 'comp_door', TILE, TILE, (g) => {
    r(g, COL.grey, 0, 0, TILE, TILE);
    r(g, 0xcfe8ff, 4, 2, 24, 28);
    r(g, COL.blueMid, 4, 2, 24, 4);
    r(g, COL.greyDark, 24, 16, 3, 3);
  });
  make(scene, 'occupied', 8, 8, (g) => {
    r(g, COL.red, 0, 0, 8, 8);
  });
  make(scene, 'free', 8, 8, (g) => {
    r(g, 0x2ecc71, 0, 0, 8, 8);
  });
  make(scene, 'unit_ac', TILE, TILE, (g) => {
    r(g, COL.white, 0, 0, TILE, 14);
    r(g, COL.steel, 3, 14, 26, 12);
    r(g, COL.blueLight, 6, 17, 20, 2);
    r(g, COL.blueLight, 6, 21, 20, 2);
    r(g, COL.greyDark, 0, 26, TILE, 6);
  });
  make(scene, 'unit_heat', TILE, TILE, (g) => {
    r(g, COL.white, 0, 0, TILE, 14);
    r(g, COL.steel, 3, 14, 26, 12);
    r(g, 0xff8a3d, 6, 17, 20, 2);
    r(g, 0xff8a3d, 6, 21, 20, 2);
    r(g, COL.greyDark, 0, 26, TILE, 6);
  });

  make(scene, 'player', 24, 24, (g) => {
    person(g, COL.blue, 0x3b2a1a, COL.red);
    r(g, COL.red, 7, 0, 10, 3); // cap
    r(g, COL.red, 6, 3, 12, 1);
    r(g, COL.white, 11, 10, 2, 5); // shirt
  });
  const looks: Array<[number, number, number]> = [
    [0xc0392b, 0x222222, 0xf5f5f5],
    [0x27ae60, 0xe1b12c, 0x333333],
    [0xe1b12c, 0x5d4037, 0x6d4c41],
    [0x8e7cc3, 0x9e9e9e, 0x4b3b6e],
  ];
  looks.forEach(([shirt, hair, accent], i) => {
    make(scene, `passenger${i}`, 24, 24, (g) => person(g, shirt, hair, accent, i % 2 === 1));
  });
  make(scene, 'npc_attendant', 24, 24, (g) => {
    person(g, COL.white, 0x8b3a1b, COL.red, true);
    r(g, COL.red, 7, 11, 10, 8); // apron
    r(g, COL.white, 9, 13, 6, 3);
  });
  make(scene, 'npc_commuter', 24, 24, (g) => {
    person(g, 0x2e7d32, 0x212121, 0x1b5e20);
    r(g, 0x5d4037, 17, 10, 5, 9); // backpack
  });
  make(scene, 'npc_dispatcher', 24, 24, (g) => {
    person(g, 0xff8f00, 0x4e342e, COL.white, true);
    r(g, COL.steel, 8, 0, 8, 2); // hard-hat
    r(g, COL.white, 6, 12, 12, 2); // hi-vis stripe
  });
  make(scene, 'led_dots', 4, 4, (g) => {
    r(g, 0x000000, 0, 0, 4, 1);
    r(g, 0x000000, 0, 0, 1, 4);
  });
  make(scene, 'pixel', 2, 2, (g) => r(g, 0xffffff, 0, 0, 2, 2));
}
