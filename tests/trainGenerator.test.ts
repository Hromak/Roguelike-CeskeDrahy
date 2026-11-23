import { describe, expect, it } from 'vitest';
import {
  AISLE_ROW,
  MIN_CAR_WIDTH,
  generateTrain,
  isWalkable,
  type TrainLayout,
} from '../src/core/trainGenerator';
import { moveWithCollision } from '../src/core/movement';

function reachableFrom(l: TrainLayout, sx: number, sy: number): Set<string> {
  const seen = new Set<string>();
  const stack: Array<[number, number]> = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop() as [number, number];
    const k = `${x},${y}`;
    if (seen.has(k) || !isWalkable(l, x, y)) continue;
    seen.add(k);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);

describe('trainGenerator', () => {
  it('is deterministic: same seed = same train, different seeds differ', () => {
    expect(generateTrain(123)).toEqual(generateTrain(123));
    const a = JSON.stringify(generateTrain(1).cars);
    expect(SEEDS.some((s) => JSON.stringify(generateTrain(s).cars) !== a)).toBe(true);
  });

  it.each(SEEDS)('seed %i: every car is wide enough and all car types are present', (seed) => {
    const l = generateTrain(seed);
    for (const car of l.cars) expect(car.width).toBeGreaterThanOrEqual(MIN_CAR_WIDTH);
    const types = new Set(l.cars.map((c) => c.type));
    for (const t of ['open', 'compartment', 'dining', 'vestibule']) {
      expect(types.has(t as never)).toBe(true);
    }
  });

  it.each(SEEDS)('seed %i: walkable path first car to last, cars joined, aisle clear', (seed) => {
    const l = generateTrain(seed);
    const reach = reachableFrom(l, l.start.x, l.start.y);
    expect(reach.has(`${l.end.x},${l.end.y}`)).toBe(true);
    for (const car of l.cars) {
      for (let x = car.x0 + 1; x < car.x0 + car.length - 1; x++) {
        for (let dy = -1; dy <= 1; dy++) expect(reach.has(`${x},${AISLE_ROW + dy}`)).toBe(true);
      }
    }
    expect(l.doors.length).toBe((l.cars.length - 1) * 6);
  });

  it('all spawn points are reachable and wall units exist', () => {
    const l = generateTrain(99);
    const reach = reachableFrom(l, l.start.x, l.start.y);
    for (const p of l.spawnPoints) expect(reach.has(`${p.x},${p.y}`)).toBe(true);
    expect(l.interactables.some((i) => i.kind === 'unit')).toBe(true);
  });

  it('movement stops at walls and moves in open aisle', () => {
    const l = generateTrain(5);
    const p = moveWithCollision(l, l.start.x * 32 + 16, 16, 0, -500);
    expect(p.y).toBeGreaterThan(0);
    const q = moveWithCollision(l, l.start.x * 32 + 16, l.start.y * 32 + 16, 10, 0);
    expect(q.x).toBeGreaterThan(l.start.x * 32 + 16);
  });
});
