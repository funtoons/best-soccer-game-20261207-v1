// rules.js — restarts: kickoff after a goal or a half, throw-ins, corners and
// goal kicks. The ball is placed, the nearest player of the taking team is put
// on it, and play resumes after a short freeze.

import { PITCH } from './config.js';
import { outOfBounds, restartSpot } from './pitch.js';
import { nearestPlayer } from './teams.js';
import { takePossession } from './tackling.js';

export const RESTART_LABELS = {
  throw: 'THROW-IN',
  corner: 'CORNER',
  goalkick: 'GOAL KICK',
  kickoff: 'KICK-OFF',
};

// Reset both teams to formation for a kickoff; the conceding team's forward
// starts with the ball at the centre spot.
export function doKickoff(game, teamWithBall) {
  const g = game;
  for (const tid of ['home', 'away']) {
    for (const p of g.teams[tid].players) p.resetToAnchor();
  }
  const taker = g.teams[teamWithBall].players.find((p) => p.role === 'FW');
  taker.x = PITCH.centerX - g.teams[teamWithBall].attackDir * 22;
  taker.y = PITCH.centerY;
  taker.restartTaker = true;
  g.ball.reset(PITCH.centerX, PITCH.centerY);
  takePossession(taker, g.ball);
  g.match.kickoff();
}

// Handle a ball that left the pitch. Returns true when a restart was started.
export function handleOutOfBounds(game) {
  const g = game;
  const ball = g.ball;
  if (ball.z > 0) return false; // still flying: it may come back down in play
  const oob = outOfBounds(ball.x, ball.y, ball.lastTouch, 'home');
  if (!oob) return false;
  if (oob.kind === 'goal') {
    // A ball that crossed under the bar is a goal (handled by game.js). A ball
    // that crossed OVER the bar lands here: goal kick or corner instead.
    if (!ball.overBar) return false;
    const fakeY =
      ball.y < PITCH.centerY ? PITCH.centerY - PITCH.goalHalf - 2 : PITCH.centerY + PITCH.goalHalf + 2;
    const fixed = outOfBounds(ball.x, fakeY, ball.lastTouch, 'home');
    if (!fixed || fixed.kind === 'goal') return false;
    ball.overBar = false;
    startRestart(g, fixed);
    return true;
  }
  ball.overBar = false;
  startRestart(g, oob);
  return true;
}

function startRestart(g, oob) {
  const ball = g.ball;
  const spot = restartSpot(oob.kind, oob.side, ball.x, ball.y);
  ball.reset(spot.x, spot.y);
  const taker = nearestPlayer(g.teams[oob.team], spot.x, spot.y);
  // Corner taker stands beside the ball, not on it.
  if (oob.kind === 'corner') {
    taker.x = spot.x + (spot.x < PITCH.centerX ? 26 : -26);
    taker.y = spot.y + (spot.y < PITCH.centerY ? 26 : -26);
  } else {
    taker.x = spot.x;
    taker.y = spot.y;
  }
  taker.restartTaker = true;
  takePossession(taker, ball);
  g.match.beginRestart({
    kind: oob.kind,
    team: oob.team,
    label: RESTART_LABELS[oob.kind],
    side: oob.side,
  });
  g.stats.recordRestart(oob.kind, oob.team);
}
