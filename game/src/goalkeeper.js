// goalkeeper.js — the keeper patrols his six-yard box, tracks the ball's height
// on the line, and dives at shots that are heading for his goal.

import { PITCH } from './config.js';
import { clamp, dist } from './util.js';
import { sixYardBox } from './pitch.js';
import { playPass } from './passing.js';

export class KeeperBrain {
  constructor(game, teamId) {
    this.game = game;
    this.teamId = teamId;
    this.diveTimer = 0;
    this.diveX = 0;
    this.diveY = 0;
    this.reactTimer = 0; // reaction delay before a dive starts
    this.holdTimer = 0; // how long the keeper has held the ball
  }

  get keeper() {
    return this.game.teams[this.teamId].players.find((p) => p.role === 'GK');
  }

  update(dt) {
    const g = this.game;
    const k = this.keeper;
    if (!k) return;
    const ball = g.ball;
    const team = g.teams[this.teamId];
    const ownX = team.attackDir === 1 ? PITCH.left : PITCH.right;
    const box = sixYardBox(team.attackDir === 1 ? 'left' : 'right');
    const dir = team.attackDir === 1 ? 1 : -1; // outward from the goal line

    // With the ball: hold it a beat, then distribute upfield. A keeper who
    // never passes deadlocks the match (and can never be tackled).
    if (ball.carrier === k) {
      this.holdTimer += dt;
      if (this.holdTimer > 0.7) {
        this.holdTimer = 0;
        // Distribute upfield: toward the goal this team attacks.
        const upfield = team.attackDir === 1 ? 0 : Math.PI;
        const recv = playPass(k, team.players, ball, upfield, g.audio);
        if (!recv) {
          // No short option: clear it long toward the far half.
          const gx = team.attackDir === 1 ? PITCH.right - 200 : PITCH.left + 200;
          const dx = gx - ball.x;
          const dy = PITCH.centerY + (k.y < PITCH.centerY ? -90 : 90) - ball.y;
          const d = Math.hypot(dx, dy) || 1;
          ball.kick((dx / d) * 640, (dy / d) * 640, 120, this.teamId);
        }
        g.stats.recordPass(this.teamId, true);
      }
      return;
    }
    this.holdTimer = 0;

    // An opponent dribbling at our goal: come out and cut the angle instead
    // of waiting on the line — otherwise a carrier can walk the ball in.
    const carrier = ball.carrier;
    if (carrier && carrier.team !== this.teamId && Math.abs(carrier.x - ownX) < 190) {
      // Stay near the centre line so a shot to either post is reachable;
      // tracking the carrier's y too closely strands the keeper far-side.
      const gx = ownX + dir * 36;
      const gy = clamp(
        PITCH.centerY + (carrier.y - PITCH.centerY) * 0.25,
        PITCH.centerY - 70,
        PITCH.centerY + 70,
      );
      k.moveToward(gx, gy, dt, true);
      k.clampToPitch();
      return;
    }

    if (this.diveTimer > 0) {
      // Reaction delay: the keeper reads the shot late, then dives.
      if (this.reactTimer > 0) {
        this.reactTimer -= dt;
        k.clampToPitch();
        return;
      }
      // Dive burst: the keeper sprints 20% faster while diving.
      k.speedMul = 1.2;
      this.diveTimer -= dt;
      k.moveToward(this.diveX, this.diveY, dt, true);
      if (this.diveTimer <= 0) k.speedMul = 1;
      k.clampToPitch();
      return;
    }

    // A shot is incoming: the ball is fast, low, and heading for our goal.
    const ballSpeed = ball.speed();
    const headingHome =
      (team.attackDir === 1 && ball.vx < -260) || (team.attackDir === -1 && ball.vx > 260);
    const nearGoal = Math.abs(ball.x - ownX) < 330;
    const onTarget =
      ball.y > PITCH.centerY - PITCH.goalHalf - 30 && ball.y < PITCH.centerY + PITCH.goalHalf + 30;
    if (ball.carrier === null && ballSpeed > 300 && headingHome && nearGoal && onTarget) {
      // Dive to intercept where the ball will cross the line.
      const t = Math.abs((ownX - ball.x) / (ball.vx || 1));
      const crossY = ball.y + ball.vy * t;
      const saveSkill = this.teamId === 'away' ? g.difficulty.react : 0.5;
      // The further the shot is placed from the keeper, the worse his read:
      // central shots are saved, well-placed corner shots beat him.
      const err = (1 - saveSkill) * 40 + Math.abs(crossY - k.y) * 0.3;
      this.diveX = ownX + dir * 14;
      this.diveY = clamp(crossY + g.rng.range(-err, err), PITCH.centerY - PITCH.goalHalf - 10, PITCH.centerY + PITCH.goalHalf + 10);
      // Hold the dive until the ball has had time to cross the line,
      // so slow shots do not catch the keeper wandering back to patrol.
      this.diveTimer = t + 0.3;
      this.reactTimer = 0.12;
      g.diveLog.push({ at: g.time.toFixed(2), team: this.teamId, kx: Math.round(k.x), ky: Math.round(k.y), diveX: this.diveX, diveY: Math.round(this.diveY), ballX: Math.round(ball.x), ballY: Math.round(ball.y), v: Math.round(ballSpeed) });
      k.moveToward(this.diveX, this.diveY, dt, true);
      k.clampToPitch();
      return;
    }

    // Otherwise patrol the box, tracking the ball's line.
    const patrolX = ownX + dir * 34;
    const trackY = clamp(
      PITCH.centerY + (ball.y - PITCH.centerY) * 0.42,
      box.y + 8,
      box.y + box.h - 8,
    );
    // Step out to smother a loose ball rolling into the box.
    if (ball.carrier === null && ball.z === 0 && dist(ball.x, ball.y, ownX, PITCH.centerY) < 170) {
      k.moveToward(ball.x, ball.y, dt, true);
    } else {
      k.moveToward(patrolX, trackY, dt, false);
    }
    k.clampToPitch();
  }
}
