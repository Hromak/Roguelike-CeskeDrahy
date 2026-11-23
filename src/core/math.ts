export const clamp = (v: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, v));
