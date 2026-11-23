import { TILE, isWalkable, type TrainLayout } from './trainGenerator';

/** Radius of the player's collision box in pixels. */
export const PLAYER_RADIUS = 10;

function blocked(layout: TrainLayout, px: number, py: number, r: number): boolean {
  for (const cx of [px - r, px + r]) {
    for (const cy of [py - r, py + r]) {
      if (!isWalkable(layout, Math.floor(cx / TILE), Math.floor(cy / TILE))) return true;
    }
  }
  return false;
}

/** Axis-separated tile collision; returns the new pixel position. */
export function moveWithCollision(
  layout: TrainLayout,
  x: number,
  y: number,
  dx: number,
  dy: number,
  r = PLAYER_RADIUS,
): { x: number; y: number } {
  let nx = x;
  let ny = y;
  if (!blocked(layout, x + dx, y, r)) nx = x + dx;
  if (!blocked(layout, nx, y + dy, r)) ny = y + dy;
  return { x: nx, y: ny };
}
