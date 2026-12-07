// shooting.js — hold-to-charge shooting. Power grows while the key is held;
// release fires toward the goal with an aim offset, and strong shots rise.

import { PITCH, TUNE } from './config.js';
import { clamp } from './util.js';

export class ShotCharger {
  constructor() {
    this.charging = false;
    this.power = 0; // 0..1
    this.aim = 0; // -1 (low/near post) .. +1 (high/far post), from up/down keys
  }

  start() {
    this.charging = true;
    this.power = 0.12;
  }

  update(dt, aimInput) {
    if (!this.charging) return;
    this.power = Math.min(1, this.power + dt / TUNE.shotChargeTime);
    this.aim = clamp(this.aim + aimInput * dt * 2.2, -1, 1);
  }

  release() {
    const p = this.power;
    this.charging = false;
    this.power = 0;
    const aim = this.aim;
    this.aim = 0;
    return { power: p, aim };
  }

  cancel() {
    this.charging = false;
    this.power = 0;
    this.aim = 0;
  }
}

// Fire a shot from the shooter's feet toward the goal they attack.
// `err` is the shooter's inaccuracy in pixels (difficulty + tiredness widen it).
export function takeShot(shooter, ball, goalY, err, rng, power, aim, audio) {
  const gx = shooter.teamAttackDir === 1 ? PITCH.right + 24 : PITCH.left - 24;
  // Aim across the mouth: -1 = near post, +1 = far post, plus error.
  const targetY = goalY + aim * (PITCH.goalHalf - 18) + (rng ? rng.range(-err, err) : 0);
  const dx = gx - ball.x;
  const dy = targetY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = TUNE.shotMinSpeed + power * (TUNE.shotMaxSpeed - TUNE.shotMinSpeed);
  // Strong shots rise: the ball leaves the grass and can clear the bar.
  const vz = 60 + power * power * 420;
  ball.kick((dx / d) * speed, (dy / d) * speed, vz, shooter.team);
  shooter.kickTimer = 0.3;
  if (audio) audio.kick(0.5 + power * 0.5);
  return { speed, vz };
}
