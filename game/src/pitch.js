// pitch.js — pitch geometry queries: zones, goal mouths, out-of-bounds tests.
// Everything else asks the pitch; nothing hard-codes a coordinate twice.

import { PITCH } from './config.js';

export function goalMouthY() {
  return { top: PITCH.centerY - PITCH.goalHalf, bottom: PITCH.centerY + PITCH.goalHalf };
}

export function isInGoalMouth(y) {
  const m = goalMouthY();
  return y > m.top && y < m.bottom;
}

// Which goal a team attacks: 'left' or 'right'.
export function attackGoalX(team) {
  return team.attackDir === 1 ? PITCH.right : PITCH.left;
}

export function ownGoalX(team) {
  return team.attackDir === 1 ? PITCH.left : PITCH.right;
}

// Is the point inside the pitch rectangle (ignoring goals)?
export function insidePitch(x, y) {
  return x >= PITCH.left && x <= PITCH.right && y >= PITCH.top && y <= PITCH.bottom;
}

// Out-of-bounds classification for a ball at (x, y).
// Returns null while in play, else { kind: 'goal'|'throw'|'corner'|'goalkick',
// team: the team that takes the restart, side }.
export function outOfBounds(x, y, lastTouchTeamId, homeId) {
  const m = goalMouthY();
  // Crossed a goal line.
  if (x < PITCH.left || x > PITCH.right) {
    if (y > m.top && y < m.bottom) return { kind: 'goal', side: x < PITCH.left ? 'left' : 'right' };
    // Attacker touched it last -> goal kick for the defending team.
    const attacking = x < PITCH.left ? 'away' : 'home'; // left goal is attacked by away
    // otherwise a corner for the attackers.
    if (lastTouchTeamId === attacking) {
      return { kind: 'goalkick', team: attacking === 'home' ? 'away' : 'home', side: x < PITCH.left ? 'left' : 'right' };
    }
    return { kind: 'corner', team: attacking, side: x < PITCH.left ? 'left' : 'right' };
  }
  // Crossed a touchline: throw-in for the team that did NOT touch it last.
  if (y < PITCH.top || y > PITCH.bottom) {
    return {
      kind: 'throw',
      team: lastTouchTeamId === homeId ? 'away' : 'home',
      side: y < PITCH.top ? 'top' : 'bottom',
    };
  }
  return null;
}

// Where a restart ball is placed.
export function restartSpot(kind, side, ballX, ballY) {
  if (kind === 'throw') {
    return {
      x: Math.max(PITCH.left + 24, Math.min(PITCH.right - 24, ballX)),
      y: side === 'top' ? PITCH.top + 14 : PITCH.bottom - 14,
    };
  }
  if (kind === 'corner') {
    const gx = side === 'left' ? PITCH.left + 16 : PITCH.right - 16;
    const gy = ballY < PITCH.centerY ? PITCH.top + 16 : PITCH.bottom - 16;
    return { x: gx, y: gy };
  }
  if (kind === 'goalkick') {
    const gx = side === 'left' ? PITCH.left + 130 : PITCH.right - 130;
    return { x: gx, y: PITCH.centerY };
  }
  return { x: PITCH.centerX, y: PITCH.centerY };
}

// Penalty-box rectangle for a given goal side, for the keeper's patrol zone.
export function penaltyBox(side) {
  const depth = 150;
  const half = 130;
  if (side === 'left') {
    return { x: PITCH.left, y: PITCH.centerY - half, w: depth, h: half * 2 };
  }
  return { x: PITCH.right - depth, y: PITCH.centerY - half, w: depth, h: half * 2 };
}

// The six-yard box (keeper's home) for a goal side.
export function sixYardBox(side) {
  const depth = 70;
  const half = 70;
  if (side === 'left') {
    return { x: PITCH.left, y: PITCH.centerY - half, w: depth, h: half * 2 };
  }
  return { x: PITCH.right - depth, y: PITCH.centerY - half, w: depth, h: half * 2 };
}
