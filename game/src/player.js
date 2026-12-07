// player.js — one footballer: movement with acceleration, sprint + stamina,
// facing, and the little state the renderer and AI read (tired, controlled).

import { PITCH, TUNE } from './config.js';
import { clamp } from './util.js';

let NEXT_ID = 1;

export class Player {
  constructor(team, spot) {
    this.id = NEXT_ID++;
    this.team = team; // 'home' | 'away'
    this.role = spot.role;
    this.num = spot.num;
    this.homeX = spot.x; // formation anchor (set by teams.js)
    this.homeY = spot.y;
    this.x = spot.x;
    this.y = spot.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = team.attackDir === 1 ? 0 : Math.PI; // face the goal we attack
    this.stamina = TUNE.staminaMax;
    this.sprinting = false;
    this.controlled = false; // the human's current player
    this.tackleTimer = 0; // cooldown after a tackle lunge
    this.tackleAnim = 0; // lunge animation clock
    this.stealTimer = 0; // cooldown between standing-steal attempts
    this.kickTimer = 0; // brief cooldown after kicking
    this.celebrate = 0; // goal-celebration clock
    this.targetX = spot.x; // AI steering target
    this.targetY = spot.y;
    this.speedMul = 1; // difficulty / tiredness multiplier
  }

  get tired() {
    return this.stamina < TUNE.staminaTiredBelow;
  }

  get topSpeed() {
    let s = this.sprinting ? TUNE.sprintSpeed : TUNE.walkSpeed;
    if (this.role === 'GK') s = TUNE.gkSpeed;
    if (this.tired) s *= 0.82;
    return s * this.speedMul;
  }

  // Steer toward (mx, my) with acceleration; sprint drains stamina.
  moveToward(mx, my, dt, wantSprint) {
    const dx = mx - this.x;
    const dy = my - this.y;
    const d = Math.hypot(dx, dy);
    let ax = 0;
    let ay = 0;
    if (d > 10) {
      ax = (dx / d) * TUNE.accel;
      ay = (dy / d) * TUNE.accel;
    } else {
      // Arrived: brake early instead of coasting past the target forever
      // (a diving keeper must settle on the line, not fly past it).
      const f = Math.exp(-8 * dt);
      this.vx *= f;
      this.vy *= f;
    }
    this.vx += ax * dt;
    this.vy += ay * dt;
    // Cap speed.
    const sp = Math.hypot(this.vx, this.vy);
    const top = this.topSpeed;
    if (sp > top) {
      this.vx = (this.vx / sp) * top;
      this.vy = (this.vy / sp) * top;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Sprint costs stamina only while actually moving fast.
    this.sprinting = wantSprint && sp > top * 0.55 && this.stamina > 1;
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - TUNE.staminaDrain * dt);
    else this.stamina = Math.min(TUNE.staminaMax, this.stamina + TUNE.staminaRegen * dt);
    if (sp > 12) this.facing = Math.atan2(this.vy, this.vx);
    this._decayTimers(dt);
  }

  // Direct velocity control for the human player (snappier than steering).
  moveVector(vx, vy, dt, wantSprint) {
    const mag = Math.hypot(vx, vy);
    if (mag > 0.01) {
      const top = this.topSpeed;
      const nx = vx / mag;
      const ny = vy / mag;
      const want = top;
      this.vx += (nx * want - this.vx) * Math.min(1, 14 * dt);
      this.vy += (ny * want - this.vy) * Math.min(1, 14 * dt);
      this.facing = Math.atan2(ny, nx);
    } else {
      // Friction stop.
      const f = Math.exp(-10 * dt);
      this.vx *= f;
      this.vy *= f;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const sp = Math.hypot(this.vx, this.vy);
    this.sprinting = wantSprint && sp > 150 && this.stamina > 1;
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - TUNE.staminaDrain * dt);
    else this.stamina = Math.min(TUNE.staminaMax, this.stamina + TUNE.staminaRegen * dt);
    this._decayTimers(dt);
  }

  _decayTimers(dt) {
    if (this.tackleTimer > 0) this.tackleTimer -= dt;
    if (this.tackleAnim > 0) this.tackleAnim -= dt;
    if (this.stealTimer > 0) this.stealTimer -= dt;
    if (this.kickTimer > 0) this.kickTimer -= dt;
    if (this.celebrate > 0) this.celebrate -= dt;
  }

  // Keep inside the pitch (goalkeepers may step a little past the line).
  clampToPitch(pad = 6) {
    const extra = this.role === 'GK' ? 26 : 0;
    this.x = clamp(this.x, PITCH.left - extra, PITCH.right + extra);
    this.y = clamp(this.y, PITCH.top - pad, PITCH.bottom + pad);
  }

  resetToAnchor() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.stamina = TUNE.staminaMax;
    this.tackleTimer = 0;
    this.celebrate = 0;
  }
}
