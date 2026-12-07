// crowd.js — the stands: a few hundred fans as coloured dots that sway,
// plus the goal wave that rolls through them when the ball crosses the line.

import { PITCH } from './config.js';
import { makeRng } from './rng.js';

const SHIRTS = ['#f2f2f2', '#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ff8c42', '#8ecae6', '#e07a5f'];

export class Crowd {
  constructor(seed = 11) {
    const rng = makeRng(seed);
    this.fans = [];
    // Stands run along the top and bottom of the pitch, plus both ends.
    const zones = [
      { x0: PITCH.left - 30, x1: PITCH.right + 30, y0: PITCH.top - 58, y1: PITCH.top - 13, rows: 3 },
      { x0: PITCH.left - 30, x1: PITCH.right + 30, y0: PITCH.bottom + 13, y1: PITCH.bottom + 58, rows: 3 },
      { x0: PITCH.left - 52, x1: PITCH.left - 6, y0: PITCH.top + 40, y1: PITCH.bottom - 40, rows: 2 },
      { x0: PITCH.right + 6, x1: PITCH.right + 52, y0: PITCH.top + 40, y1: PITCH.bottom - 40, rows: 2 },
    ];
    for (const z of zones) {
      for (let r = 0; r < z.rows; r++) {
        const horizontal = z.y1 - z.y0 < z.x1 - z.x0;
        const count = horizontal ? 96 : 18;
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const jitter = rng.range(-4, 4);
          const x = horizontal ? z.x0 + t * (z.x1 - z.x0) + jitter : z.x0 + (r / z.rows) * (z.x1 - z.x0) + jitter;
          const y = horizontal ? z.y0 + (r / z.rows) * (z.y1 - z.y0) + jitter : z.y0 + t * (z.y1 - z.y0) + jitter;
          this.fans.push({
            x, y,
            color: SHIRTS[Math.floor(rng.next() * SHIRTS.length)],
            phase: rng.next() * Math.PI * 2,
            amp: rng.range(1, 3.2),
            // Fans near the goal the ball just entered jump first.
            distToLeft: Math.abs(x - PITCH.left),
            distToRight: Math.abs(x - PITCH.right),
          });
        }
      }
    }
    this.excitement = 0; // 0..1, decays
    this.waveT = 99; // seconds since the last goal wave
    this.waveSide = 'right';
  }

  celebrate(side) {
    this.excitement = 1;
    this.waveT = 0;
    this.waveSide = side;
  }

  update(dt) {
    this.excitement = Math.max(0, this.excitement - dt * 0.25);
    this.waveT += dt;
  }

  // How high this fan is jumping right now (0 = seated).
  jump(fan, time) {
    const base = Math.sin(time * 2.2 + fan.phase) * fan.amp * (0.4 + this.excitement);
    if (this.waveT > 3) return base;
    // The wave travels away from the goal that was just scored in.
    const d = this.waveSide === 'left' ? fan.distToLeft : fan.distToRight;
    const wavePos = this.waveT * 620;
    const near = Math.max(0, 1 - Math.abs(d - wavePos) / 150);
    return base + near * 9;
  }
}
