import Phaser from 'phaser';
import { getSettings } from './widgets';

/** Tiny synthesized sound effects (no audio assets). Silently does nothing without WebAudio. */
export function tone(
  scene: Phaser.Scene,
  freq: number,
  duration = 0.12,
  type: OscillatorType = 'square',
  delay = 0,
): void {
  try {
    const mgr = scene.sound as Phaser.Sound.WebAudioSoundManager;
    const ctx = mgr.context;
    if (!ctx) return;
    const vol = getSettings(scene).volume * 0.12;
    if (vol <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration);
  } catch {
    /* audio is optional */
  }
}

export const sfx = {
  blip: (s: Phaser.Scene) => tone(s, 660, 0.07),
  door: (s: Phaser.Scene) => tone(s, 330, 0.1, 'triangle'),
  chime: (s: Phaser.Scene) => {
    tone(s, 880, 0.25, 'sine');
    tone(s, 660, 0.3, 'sine', 0.2);
  },
  bad: (s: Phaser.Scene) => tone(s, 140, 0.3, 'sawtooth'),
  good: (s: Phaser.Scene) => {
    tone(s, 523, 0.1, 'triangle');
    tone(s, 784, 0.15, 'triangle', 0.1);
  },
  hit: (s: Phaser.Scene) => tone(s, 200, 0.1, 'square'),
};
