import type { Choice, DialogueNode } from '../core/dialogue';
import type { Effects, Style } from '../core/types';

/** Tiny builders so dialogue data stays readable. */
const make =
  (style: Style) =>
  (cs: string, en: string, effects: Effects, next?: string, mature = false): Choice => ({
    style,
    text: { cs, en },
    effects,
    ...(next ? { next } : {}),
    ...(mature ? { mature: true } : {}),
  });

/** Official ČD protocol. */
export const off = make('official');
/** Sarcastic / dark humour. */
export const sar = make('sarcastic');
/** Empathetic / flirty. */
export const emp = make('empathetic');

export function node(
  id: string,
  speaker: string,
  line: [cs: string, en: string],
  choices: Choice[],
  mature = false,
): DialogueNode {
  return { id, speaker, line: { cs: line[0], en: line[1] }, mature, choices };
}
