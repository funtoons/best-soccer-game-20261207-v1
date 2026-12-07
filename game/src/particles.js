// particles.js — confetti on goals, grass kicked up by sprints, the net ripple
// and the little speed lines behind a hard shot. Purely cosmetic, capped.

import { makeRng } from './rng.js';

const CONFETTI_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#e8491d', '#f2f2f2'];

export class Particles {
  constructor(seed = 23) {
    this.rng = makeRng(seed);
    this.list = [];
  }

  burstConfetti(x, y, n = 90) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        kind: 'confetti',
        x, y,
        vx: this.rng.range(-220, 220),
        vy: this.rng.range(-170, -30),
        life: this.rng.range(2.0, 3.4),
        age: 0,
        color: CONFETTI_COLORS[Math.floor(this.rng.next() * CONFETTI_COLORS.length)],
        size: this.rng.range(3, 7),
        rot: this.rng.range(0, Math.PI * 2),
        vr: this.rng.range(-6, 6),
      });
    }
  }

  grassKick(x, y) {
    if (this.list.length > 320) return;
    for (let i = 0; i < 3; i++) {
      this.list.push({
        kind: 'grass',
        x: x + this.rng.range(-6, 6),
        y: y + this.rng.range(-6, 6),
        vx: this.rng.range(-40, 40),
        vy: this.rng.range(-70, -10),
        life: this.rng.range(0.3, 0.6),
        age: 0,
        color: '#7ec850',
        size: this.rng.range(2, 4),
        rot: 0,
        vr: 0,
      });
    }
  }

  netRipple(x, y) {
    for (let i = 0; i < 14; i++) {
      this.list.push({
        kind: 'net',
        x: x + this.rng.range(-8, 8),
        y: y + this.rng.range(-40, 40),
        vx: 0, vy: 0,
        life: this.rng.range(0.4, 0.8),
        age: 0,
        color: '#ffffff',
        size: this.rng.range(2, 4),
        rot: 0, vr: 0,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      if (p.kind === 'confetti') p.vy += 260 * dt;
      if (p.kind === 'grass') p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
