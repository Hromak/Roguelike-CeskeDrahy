import { Rng, subSeed } from './rng';
import type { CarType } from './types';

export const TILE = 32;
export const WORLD_H = 12;
/** Row of the central aisle; rows AISLE_ROW-1..AISLE_ROW+1 are always a clear 3-tile aisle. */
export const AISLE_ROW = 6;
export const MIN_CAR_WIDTH = 8;

export type TileKind = 'void' | 'floor' | 'wall' | 'seat' | 'table' | 'counter' | 'door';

export interface Car {
  index: number;
  type: CarType;
  /** First world column of the car. */
  x0: number;
  /** Length along the train, in tiles. */
  length: number;
  /** Cross-train width in tiles (>= MIN_CAR_WIDTH). */
  width: number;
  /** First world row of the car. */
  top: number;
}

export interface Interactable {
  id: string;
  kind: 'toilet' | 'compartment' | 'unit';
  unitType?: 'ac' | 'heating';
  x: number;
  y: number;
  carIndex: number;
  /** Toilets/compartments: someone is inside (secret event potential). */
  occupied: boolean;
}

export interface SpawnPoint {
  x: number;
  y: number;
  carIndex: number;
}

export interface TrainLayout {
  seed: number;
  tilesW: number;
  tilesH: number;
  /** tiles[y][x] */
  tiles: TileKind[][];
  cars: Car[];
  interactables: Interactable[];
  spawnPoints: SpawnPoint[];
  /** Automatic door tiles between cars. */
  doors: Array<{ x: number; y: number }>;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

const CAR_LENGTH: Record<CarType, number> = {
  open: 26,
  compartment: 28,
  dining: 26,
  vestibule: 18,
};

export function isWalkable(layout: Pick<TrainLayout, 'tiles'>, x: number, y: number): boolean {
  const t = layout.tiles[y]?.[x];
  return t === 'floor' || t === 'door';
}

export function carAt(layout: TrainLayout, tileX: number): Car | undefined {
  return layout.cars.find((c) => tileX >= c.x0 && tileX < c.x0 + c.length);
}

export function generateTrain(seed: number): TrainLayout {
  const rng = new Rng(subSeed(seed, 0x7a11));
  // Every train contains each car type at least once, plus one extra open/compartment car.
  const types: CarType[] = rng.shuffle<CarType>([
    'open',
    'compartment',
    'dining',
    'vestibule',
    rng.pick<CarType>(['open', 'compartment']),
  ]);

  const cars: Car[] = [];
  let x = 0;
  for (const [index, type] of types.entries()) {
    const length = CAR_LENGTH[type];
    const width = rng.int(10, 12);
    cars.push({ index, type, x0: x, length, width, top: AISLE_ROW - Math.floor(width / 2) });
    x += length;
  }
  const tilesW = x;
  const tiles: TileKind[][] = Array.from({ length: WORLD_H }, () =>
    Array.from({ length: tilesW }, () => 'void' as TileKind),
  );

  const interactables: Interactable[] = [];
  const units: Interactable[] = [];
  for (const car of cars) buildCar(car, tiles, interactables, units, rng, cars.length);

  const doors: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < cars.length - 1; i++) {
    const a = cars[i] as Car;
    const b = cars[i + 1] as Car;
    for (let dy = -1; dy <= 1; dy++) {
      for (const dx of [a.x0 + a.length - 1, b.x0]) {
        setTile(tiles, dx, AISLE_ROW + dy, 'door');
        doors.push({ x: dx, y: AISLE_ROW + dy });
      }
    }
  }

  const first = cars[0] as Car;
  const last = cars[cars.length - 1] as Car;
  const start = { x: first.x0 + 3, y: AISLE_ROW };
  const end = { x: last.x0 + last.length - 4, y: AISLE_ROW };

  const reachable = floodFill(tiles, start.x, start.y);
  const isReach = (px: number, py: number) => reachable.has(py * tilesW + px);

  // Keep only interactables a player can actually stand next to.
  const usable = (i: Interactable) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => isReach(i.x + (dx as number), i.y + (dy as number)));
  const finalInteractables = [...interactables, ...units].filter(usable);

  const spawnPoints: SpawnPoint[] = [];
  for (const car of cars) {
    for (let py = car.top + 1; py < car.top + car.width - 1; py++) {
      for (let px = car.x0 + 3; px < car.x0 + car.length - 3; px++) {
        if (tiles[py]?.[px] === 'floor' && isReach(px, py)) {
          spawnPoints.push({ x: px, y: py, carIndex: car.index });
        }
      }
    }
  }

  return {
    seed,
    tilesW,
    tilesH: WORLD_H,
    tiles,
    cars,
    interactables: finalInteractables,
    spawnPoints,
    doors,
    start,
    end,
  };
}

function setTile(tiles: TileKind[][], x: number, y: number, kind: TileKind): void {
  const row = tiles[y];
  if (row && x >= 0 && x < row.length) row[x] = kind;
}

function floodFill(tiles: TileKind[][], sx: number, sy: number): Set<number> {
  const w = tiles[0]?.length ?? 0;
  const seen = new Set<number>();
  const stack: Array<[number, number]> = [[sx, sy]];
  while (stack.length > 0) {
    const [cx, cy] = stack.pop() as [number, number];
    const key = cy * w + cx;
    if (seen.has(key) || !isWalkable({ tiles }, cx, cy)) continue;
    seen.add(key);
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return seen;
}

function buildCar(
  car: Car,
  tiles: TileKind[][],
  interactables: Interactable[],
  units: Interactable[],
  rng: Rng,
  carCount: number,
): void {
  const { x0, length, top, width } = car;
  const bottom = top + width - 1;
  const xEnd = x0 + length - 1;

  // Shell: floor inside, walls around.
  for (let y = top; y <= bottom; y++) {
    for (let x = x0; x <= xEnd; x++) {
      const edge = y === top || y === bottom || x === x0 || x === xEnd;
      setTile(tiles, x, y, edge ? 'wall' : 'floor');
    }
  }
  // Wide 3-tile doorways at both ends (outer ends of the train stay closed).
  for (let dy = -1; dy <= 1; dy++) {
    if (car.index > 0) setTile(tiles, x0, AISLE_ROW + dy, 'floor');
    if (car.index < carCount - 1) setTile(tiles, xEnd, AISLE_ROW + dy, 'floor');
  }

  // Seating zones on both sides of the aisle (never touching AISLE_ROW-1..+1).
  const topRows: number[] = [];
  for (let y = top + 1; y <= AISLE_ROW - 2; y++) topRows.push(y);
  const botRows: number[] = [];
  for (let y = AISLE_ROW + 2; y <= bottom - 1; y++) botRows.push(y);
  const innerFrom = x0 + 3;
  const innerTo = xEnd - 3;

  const addOccupiable = (kind: 'toilet' | 'compartment', x: number, y: number) => {
    setTile(tiles, x, y, 'wall');
    interactables.push({
      id: `${kind}-${car.index}-${x}-${y}`,
      kind,
      x,
      y,
      carIndex: car.index,
      occupied: rng.chance(0.55),
    });
  };

  if (car.type === 'open') {
    for (const rows of [topRows.slice(0, 2), botRows.slice(-2)]) {
      for (let x = innerFrom; x <= innerTo; x++) {
        if ((x - innerFrom) % 3 === 2) continue; // gap column to step into the seats
        for (const y of rows) setTile(tiles, x, y, 'seat');
      }
    }
  } else if (car.type === 'compartment') {
    for (const [rows, doorRow, fromWall] of [
      [topRows, AISLE_ROW - 2, topRows[0]],
      [botRows, AISLE_ROW + 2, botRows[botRows.length - 1]],
    ] as Array<[number[], number, number | undefined]>) {
      for (let c0 = innerFrom; c0 + 5 <= innerTo + 1; c0 += 5) {
        for (const y of rows) setTile(tiles, c0, y, 'wall'); // partition
        for (let x = c0 + 1; x <= c0 + 4; x++) {
          if (fromWall !== undefined) setTile(tiles, x, fromWall, 'seat');
          if (x !== c0 + 2 && x !== c0 + 3) setTile(tiles, x, doorRow, 'wall');
        }
        // doorway (2 tiles): occupied compartments are shut, free ones stay open
        if (rng.chance(0.55)) {
          addOccupiable('compartment', c0 + 2, doorRow);
          setTile(tiles, c0 + 3, doorRow, 'wall');
        }
      }
      // closing wall of the last partition
      for (const y of rows)
        setTile(tiles, innerFrom + 5 * Math.floor((innerTo + 1 - innerFrom) / 5), y, 'wall');
    }
  } else if (car.type === 'dining') {
    const counterFrom = xEnd - 4;
    for (const rows of [topRows, botRows]) {
      for (const y of rows)
        for (let x = counterFrom; x < xEnd; x++) setTile(tiles, x, y, 'counter');
    }
    const place = (tableRow: number | undefined, seatRows: Array<number | undefined>) => {
      if (tableRow === undefined) return;
      for (let x = innerFrom; x < counterFrom - 2; x += 4) {
        for (const tx of [x, x + 1]) {
          setTile(tiles, tx, tableRow, 'table');
          for (const sy of seatRows) if (sy !== undefined) setTile(tiles, tx, sy, 'seat');
        }
      }
    };
    place(topRows[1], [topRows[0], topRows[2]]);
    place(botRows[botRows.length - 2], [botRows[botRows.length - 1], botRows[botRows.length - 3]]);
  } else {
    // vestibule + toilets: solid cubicle block on the top side, luggage racks below
    for (const y of topRows)
      for (let x = innerFrom; x <= innerTo; x++) setTile(tiles, x, y, 'wall');
    for (let x = innerFrom + 1; x <= innerTo - 1; x += 4) addOccupiable('toilet', x, AISLE_ROW - 2);
    for (const y of botRows.slice(-1)) {
      for (const [a, b] of [
        [innerFrom, innerFrom + 2],
        [innerTo - 2, innerTo],
      ] as Array<[number, number]>) {
        for (let x = a; x <= b; x++) setTile(tiles, x, y, 'counter');
      }
    }
  }

  // Wall-mounted AC / heating units on the window walls, only where the tile in front is free floor.
  const candidates: Array<{ x: number; y: number }> = [];
  for (let x = innerFrom; x <= innerTo; x++) {
    if (tiles[top + 1]?.[x] === 'floor') candidates.push({ x, y: top });
    if (tiles[bottom - 1]?.[x] === 'floor') candidates.push({ x, y: bottom });
  }
  for (const [n, c] of rng.shuffle(candidates).slice(0, 2).entries()) {
    units.push({
      id: `unit-${car.index}-${n}`,
      kind: 'unit',
      unitType: rng.pick(['ac', 'heating'] as const),
      x: c.x,
      y: c.y,
      carIndex: car.index,
      occupied: false,
    });
  }
}
