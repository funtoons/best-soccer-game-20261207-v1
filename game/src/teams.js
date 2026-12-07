// teams.js — builds both squads from the formation, and owns the kit colours.
// Home attacks right, away attacks left; formation spots mirror across the pitch.

import { FORMATION, PITCH, TEAMS } from './config.js';
import { Player } from './player.js';

export function formationSpot(team, spot) {
  // fx runs from the team's own goal toward the opponent's goal.
  const x = team.attackDir === 1
    ? PITCH.left + spot.fx * PITCH.w
    : PITCH.right - spot.fx * PITCH.w;
  const y = PITCH.top + spot.fy * PITCH.h;
  return { x, y };
}

export function buildTeam(teamId) {
  const team = TEAMS[teamId];
  const players = FORMATION.map((spot) => {
    const at = formationSpot(team, spot);
    const p = new Player(teamId, spot);
    p.homeX = at.x;
    p.homeY = at.y;
    p.x = at.x;
    p.y = at.y;
    return p;
  });
  return { ...team, players };
}

export function goalkeeperOf(teamObj) {
  return teamObj.players.find((p) => p.role === 'GK');
}

export function outfieldOf(teamObj) {
  return teamObj.players.filter((p) => p.role !== 'GK');
}

// The outfield player nearest a point (used for auto-switching control).
export function nearestOutfield(teamObj, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of teamObj.players) {
    if (p.role === 'GK') continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// The nearest player of a team to a point, any role.
export function nearestPlayer(teamObj, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of teamObj.players) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
