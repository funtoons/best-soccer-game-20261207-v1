// tackling.js — winning the ball back: standing steals on contact, a lunge
// tackle with a cooldown, and interceptions of loose passes.

import { TUNE } from './config.js';
import { dist } from './util.js';

// A defender touching a slow ball while the carrier is close can nick it away.
// One attempt per defender per half-second: a per-frame chance would steal
// the ball the instant anyone got close.
export function tryStandingSteal(defender, ball, rng) {
  if (!ball.carrier || ball.carrier.team === defender.team) return false;
  if (ball.carrier.role === 'GK') return false;
  if (defender.stealTimer > 0) return false;
  const d = dist(defender.x, defender.y, ball.x, ball.y);
  if (d > TUNE.tackleRange + 6) return false;
  if (ball.speed() > 300) return false;
  defender.stealTimer = 0.5;
  if (rng.chance(TUNE.stealChance)) {
    takePossession(defender, ball);
    return true;
  }
  return false;
}

// The lunge: a burst toward the ball with a short recovery. Human-triggered,
// and occasionally used by AI pressers.
export function lungeTackle(player, ball, rng, audio) {
  if (player.tackleTimer > 0) return false;
  player.tackleTimer = TUNE.tackleCooldown;
  player.tackleAnim = 0.32;
  player.vx += Math.cos(player.facing) * 260;
  player.vy += Math.sin(player.facing) * 260;
  if (ball.carrier && ball.carrier.team !== player.team) {
    const d = dist(player.x, player.y, ball.x, ball.y);
    if (d < TUNE.tackleRange + 26 && rng.chance(0.7)) {
      takePossession(player, ball);
      if (audio) audio.kick(0.35);
      return true;
    }
  }
  return false;
}

// A loose ball rolling past a defender can be cut out — but not in the
// instant after it was kicked (the kicker would catch their own pass).
export function tryIntercept(player, ball) {
  if (ball.noTouch > 0) return false;
  if (ball.carrier) return false;
  if (ball.speed() < 180) return false;
  const d = dist(player.x, player.y, ball.x, ball.y);
  if (d > TUNE.playerRadius + TUNE.ballRadius + 8) return false;
  takePossession(player, ball);
  return true;
}

export function takePossession(player, ball) {
  ball.carrier = player;
  ball.lastTouch = player.team;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
}
