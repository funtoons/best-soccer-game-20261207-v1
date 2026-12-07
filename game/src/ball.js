// ball.js — the ball: rolling friction, bounces, height (z) for chips and shots,
// and the dribble link that keeps it at a carrier's feet while it is slow.

import { PITCH, TUNE } from './config.js';
import { clamp } from './util.js';

export class Ball {
  constructor() {
    this.trail = []; // recent positions for the speed streak
    this.reset(PITCH.centerX, PITCH.centerY);
    this.lastTouch = 'home'; // team id that touched it last
    this.carrier = null; // player currently dribbling it, or null
    this.spin = 0; // visual rotation
    this.overBar = false; // crossed a goal line above the crossbar: not a goal
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.z = 0; // height above the grass
    this.vz = 0;
    this.carrier = null;
    this.overBar = false;
    this.noTouch = 0;
    this.trail.length = 0;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  kick(vx, vy, vz, teamId) {
    this.vx = vx;
    this.vy = vy;
    this.vz = vz || 0;
    this.carrier = null;
    // A freshly kicked ball cannot be trapped instantly by the kicker standing
    // on top of it: it must travel first.
    this.noTouch = 0.35;
    if (teamId) this.lastTouch = teamId;
  }

  // A chip / lob: rises then falls back to the grass.
  chip(vx, vy, power, teamId) {
    this.kick(vx, vy, 260 + power * 260, teamId);
  }

  update(dt) {
    if (this.noTouch > 0) this.noTouch -= dt;
    if (this.carrier) {
      const c = this.carrier;
      const a = c.facing;
      this.x = c.x + Math.cos(a) * TUNE.dribbleDist;
      this.y = c.y + Math.sin(a) * TUNE.dribbleDist;
      this.vx = c.vx;
      this.vy = c.vy;
      this.z = 0;
      // A hard shove breaks the dribble loose.
      if (this.speed() > TUNE.dribbleMaxSpeed) this.carrier = null;
    } else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      // Rolling drag, frame-rate independent.
      const drag = Math.exp(-TUNE.ballFriction * dt);
      this.vx *= drag;
      this.vy *= drag;
      if (Math.abs(this.vx) < 4) this.vx = 0;
      if (Math.abs(this.vy) < 4) this.vy = 0;
      // Height: gravity pulls z back to 0.
      if (this.z > 0 || this.vz !== 0) {
        this.vz -= 900 * dt;
        this.z += this.vz * dt;
        if (this.z <= 0) {
          this.z = 0;
          if (Math.abs(this.vz) > 140) this.vz = -this.vz * 0.32; // small bounce
          else this.vz = 0;
        }
      }
    }
    this.spin += this.speed() * dt * 0.02;
    // Trail for the motion streak, newest first.
    this.trail.unshift({ x: this.x, y: this.y - this.z });
    if (this.trail.length > 7) this.trail.pop();
  }

  // Bounce off the touchlines / goal lines when the ball is on the ground.
  // Returns 'goal-left' / 'goal-right' when it crosses inside a goal mouth.
  bounceWalls() {
    if (this.z > TUNE.crossbarZ) return null; // flying over the bar: handled by rules
    const m = { top: PITCH.centerY - PITCH.goalHalf, bottom: PITCH.centerY + PITCH.goalHalf };
    if (this.x < PITCH.left && this.y > m.top && this.y < m.bottom) return 'goal-left';
    if (this.x > PITCH.right && this.y > m.top && this.y < m.bottom) return 'goal-right';
    return null;
  }

  // Keep the ball near the pitch: it may cross a line by a goal's depth (the
  // net), but never fly deep into the stands.
  clampToPitch() {
    this.x = clamp(this.x, PITCH.left - 28, PITCH.right + 28);
    this.y = clamp(this.y, PITCH.top - 28, PITCH.bottom + 28);
  }
}
