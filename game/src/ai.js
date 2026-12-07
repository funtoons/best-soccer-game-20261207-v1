// ai.js — the brains for every player the human does not control.
// Teammates hold a shifted formation and make runs; opponents press the carrier,
// cover space, and attack with dribbles, passes and shots when they have the ball.

import { PITCH, TUNE } from './config.js';
import { clamp, dist, stepToward } from './util.js';
import { playPass } from './passing.js';
import { takeShot } from './shooting.js';
import { attackGoalX } from './pitch.js';

// Where an outfield player should stand when their team does NOT have the ball:
// formation anchor shifted toward the ball, never past the ball's line.
export function defensiveAnchor(p, ball, team) {
  const shift = 0.32;
  const ax = p.homeX + (ball.x - PITCH.centerX) * shift * 0.55;
  const ay = p.homeY + (ball.y - PITCH.centerY) * shift * 0.5;
  // Do not drift past the ball toward the opponent's goal.
  const dir = team.attackDir;
  const cappedX = dir === 1 ? Math.min(ax, ball.x + 60) : Math.max(ax, ball.x - 60);
  return { x: clamp(cappedX, PITCH.left + 20, PITCH.right - 20), y: clamp(ay, PITCH.top + 20, PITCH.bottom - 20) };
}

// Where a player should stand when their team HAS the ball: push up, spread
// wide, and the forward makes a run behind the defence.
export function attackingAnchor(p, ball, team) {
  const push = p.role === 'FW' ? 0.16 : p.role === 'MF' ? 0.08 : 0.02;
  const ax = p.homeX + team.attackDir * PITCH.w * push;
  const ay = p.homeY + (ball.y - PITCH.centerY) * 0.18;
  return { x: clamp(ax, PITCH.left + 20, PITCH.right - 20), y: clamp(ay, PITCH.top + 20, PITCH.bottom - 20) };
}

export class Brain {
  constructor(game, teamId) {
    this.game = game;
    this.teamId = teamId;
    this.thinkTimer = 0; // staggered decisions so AI feels human
    this.decisions = new Map(); // playerId -> { until, action }
  }

  get team() {
    return this.game.teams[this.teamId];
  }

  get opp() {
    return this.game.teams[this.teamId === 'home' ? 'away' : 'home'];
  }

  get diff() {
    return this.game.difficulty;
  }

  // One tick for every AI player on this team (goalkeeper handled separately).
  update(dt) {
    const g = this.game;
    const ball = g.ball;
    const hasBall = ball.carrier && ball.carrier.team === this.teamId;
    const loose = !ball.carrier;
    const myTeam = this.team;
    for (const p of myTeam.players) {
      if (p.role === 'GK') continue;
      if (p === g.controlled) continue; // human's player
      this._updatePlayer(p, dt, hasBall, loose);
    }
  }

  _updatePlayer(p, dt, hasBall, loose) {
    const g = this.game;
    const ball = g.ball;
    const myGoalX = g.teams[this.teamId].attackDir === 1 ? PITCH.left : PITCH.right;
    const oppGoalX = attackGoalX(g.teams[this.teamId]);
    const dBall = dist(p.x, p.y, ball.x, ball.y);

    // --- With the ball: dribble upfield, pass under pressure, shoot in range.
    if (ball.carrier === p) {
      this._withBall(p, dt, oppGoalX);
      return;
    }

    // --- Ball loose: nearest player chases it.
    if (loose) {
      const nearest = this._nearestOutfield(ball.x, ball.y);
      if (nearest === p) {
        this._chase(p, ball.x, ball.y, dt, 1.0);
        return;
      }
    }

    // --- Opponent has it: nearest one or two press, the rest hold shape.
    if (!hasBall && ball.carrier) {
      const pressers = this._pressers(ball);
      if (pressers.includes(p)) {
        this._chase(p, ball.carrier.x, ball.carrier.y, dt, 0.92);
        return;
      }
      const a = defensiveAnchor(p, ball, g.teams[this.teamId]);
      p.moveToward(a.x, a.y, dt, false);
      return;
    }

    // --- We have it: support the carrier.
    if (hasBall) {
      // The closest teammate drops toward the ball as a short option.
      const a = attackingAnchor(p, ball, g.teams[this.teamId]);
      p.moveToward(a.x, a.y, dt, false);
    }
  }

  _withBall(p, dt, oppGoalX) {
    const g = this.game;
    const ball = g.ball;
    const dGoal = Math.abs(oppGoalX - ball.x);
    const goalY = PITCH.centerY;
    const dGoalY = Math.abs(ball.y - goalY);

    // A restart taker plays the ball straight away instead of dribbling
    // off the touchline: throw-ins and kick-offs are passes, not runs.
    if (p.restartTaker) {
      p.restartTaker = false;
      const recv = playPass(p, this.team.players, ball, p.facing, g.audio);
      if (recv) {
        g.stats.recordPass(this.teamId, true);
        return;
      }
    }

    // Spray it to an open teammate when far from goal instead of forcing
    // a dribble: a pass to a player with 120px of space around them.
    if (dGoal > 240) {
      let bestOpen = null;
      let bestOpenD = 120;
      for (const t of this.team.players) {
        if (t === p || t.role === 'GK') continue;
        const fwd = (t.x - ball.x) * this.team.attackDir;
        if (fwd < 20) continue;
        let oppD = Infinity;
        for (const o of this.opp.players) oppD = Math.min(oppD, dist(t.x, t.y, o.x, o.y));
        if (oppD > bestOpenD) {
          bestOpenD = oppD;
          bestOpen = t;
        }
      }
      if (bestOpen && g.rng.chance(0.02)) {
        playPass(p, this.team.players, ball, p.facing, g.audio);
        g.stats.recordPass(this.teamId, true);
        return;
      }
    }

    // Shoot when close and roughly central.
    if (dGoal < 260 && dGoalY < 190) {
      const shootErr = this.diff.shootErr * (p.tired ? 1.5 : 1);
      const power = clamp(1 - dGoal / 420, 0.35, 1);
      takeShot(p, ball, goalY, shootErr, g.rng, power, g.rng.range(-0.5, 0.5), g.audio);
      g.stats.recordShot(this.teamId, true);
      return;
    }

    // Pass when an opponent is breathing down our neck.
    const presser = this._nearestOpponent(p.x, p.y);
    const pressD = presser ? dist(p.x, p.y, presser.x, presser.y) : 999;
    if (pressD < 55 && g.rng.chance(0.5)) {
      const recv = playPass(p, this.team.players, ball, p.facing, g.audio);
      if (recv) {
        g.stats.recordPass(this.teamId, true);
        return;
      }
    }

    // Otherwise dribble toward the goal, steering around the nearest defender.
    // Stop 110px short of the line: sprinting onto it would carry the ball in.
    let tx = oppGoalX - this.team.attackDir * 110;
    let ty = goalY + (ball.y < goalY ? -40 : 40);
    if (presser && pressD < 130) {
      // Sidestep the presser, biased back toward the middle of the pitch so
      // the dribble does not run out over a touchline.
      const away = Math.atan2(p.y - presser.y, p.x - presser.x);
      tx = p.x + Math.cos(away) * 120 + this.team.attackDir * 60;
      ty = p.y + Math.sin(away) * 120;
      ty = ty * 0.7 + PITCH.centerY * 0.3;
    }
    // Never dribble along the touchline: pull back inside when close to one.
    ty = clamp(ty, PITCH.top + 60, PITCH.bottom - 60);
    if (ball.y < PITCH.top + 50 || ball.y > PITCH.bottom - 50) {
      ty = PITCH.centerY + (ball.y < PITCH.centerY ? 60 : -60);
    }
    p.moveToward(tx, clamp(ty, PITCH.top + 24, PITCH.bottom - 24), dt, pressD < 90);
  }

  _chase(p, tx, ty, dt, urgency) {
    p.speedMul = this.diff.speed * urgency;
    // Chase the ball's predicted spot, not its current one.
    p.moveToward(tx, ty, dt, dist(p.x, p.y, tx, ty) > 90);
    p.speedMul = 1;
  }

  _nearestOutfield(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.team.players) {
      if (p.role === 'GK') continue;
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  _nearestOpponent(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.opp.players) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  // The one or two nearest outfield players press the carrier.
  _pressers(ball) {
    const sorted = this.team.players
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    const n = this.diff.press > 1.1 ? 2 : 1;
    return sorted.slice(0, n);
  }
}
