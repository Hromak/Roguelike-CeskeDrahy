import type { RouteSegment, RouteStation } from '../core/types';

export const STATIONS: RouteStation[] = [
  { id: 'olomouc', name: 'Olomouc hl.n.' },
  { id: 'zabreh', name: 'Zábřeh na Moravě' },
  { id: 'ceska-trebova', name: 'Česká Třebová' },
  { id: 'pardubice', name: 'Pardubice hl.n.' },
  { id: 'kolin', name: 'Kolín' },
  { id: 'praha', name: 'Praha hl.n.' },
];

/** Segments are derived from consecutive stations; tweak the numbers here to rebalance. */
const TIMING: Array<[number, number]> = [
  [80, 0],
  [100, 3],
  [110, 5],
  [90, 4],
  [100, 6],
];

export const ROUTE: RouteSegment[] = TIMING.map(([baseSeconds, baseDelay], i) => ({
  from: (STATIONS[i] as RouteStation).id,
  to: (STATIONS[i + 1] as RouteStation).id,
  baseSeconds,
  baseDelay,
}));

export function stationName(id: string): string {
  return STATIONS.find((s) => s.id === id)?.name ?? id;
}
