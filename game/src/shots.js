// shots.js — deterministic screenshot states. Each shot starts a real match,
// then composes one exact scene with fixed positions, so the screenshots are
// true renders of the game's own code, not mock-ups.

import { PITCH } from './config.js';
import { PHASE } from './match.js';

// Place a player by id role at an exact spot.
function place(game, teamId, role, x, y, facing) {
  const p = game.teams[teamId].players.find((q) => q.role === role);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  if (facing !== undefined) p.facing = facing;
  return p;
}

function seedStats(game, shotsH, shotsA, possH) {
  const s = game.stats;
  s.shots = { home: shotsH, away: shotsA };
  s.onTarget = { home: Math.max(1, shotsH - 2), away: Math.max(1, shotsA - 2) };
  s.passes = { home: 34, away: 29 };
  s.completedPasses = { home: 29, away: 23 };
  s.possession = { home: possH, away: 100 - possH };
  s.tackles = { home: 9, away: 7 };
  s.restarts.corner = 3;
}

export function applyShot(game, name) {
  game.audio.ensure();
  game.startMatch();
  const m = game.match;

  if (name === 'cover') {
    // A live match, second half, 2–1, ball mid-attack down the right wing.
    m.score = { home: 2, away: 1 };
    m.half = 2;
    m.elapsed = m.halfSeconds - 86; // 01:26 left on the clock
    m.phase = PHASE.PLAY;
    seedStats(game, 9, 6, 54);
    game.stats.pushFeed("GOAL 67' — 2–1", 'home');
    game.stats.pushFeed("GOAL 54' — 1–1", 'away');
    game.commentary.set('The Foxes lead 2–1 — and here they come again down the right!');
    const fw = place(game, 'home', 'FW', 872, 318, -0.35);
    place(game, 'home', 'MF', 700, 420, 0);
    place(game, 'home', 'DF', 520, 240, 0);
    place(game, 'home', 'DF', 500, 470, 0);
    place(game, 'home', 'GK', 108, 360, 0);
    place(game, 'away', 'FW', 640, 300, Math.PI);
    place(game, 'away', 'MF', 760, 430, Math.PI);
    place(game, 'away', 'DF', 950, 250, Math.PI);
    place(game, 'away', 'DF', 980, 470, Math.PI);
    place(game, 'away', 'GK', 1172, 360, Math.PI);
    if (fw) {
      game.ball.reset(898, 310);
      game.ball.carrier = fw;
      game.ball.lastTouch = 'home';
      game.controlled = fw;
      fw.controlled = true;
      fw.stamina = 62;
      for (const p of game.teams.home.players) p.controlled = p === fw;
    }
    game.screen = 'play';
    game.freezeWorld = true;
    return true;
  }

  if (name === 'goal') {
    // The moment after a goal: banner, confetti, the crowd wave, 3–1.
    m.score = { home: 3, away: 1 };
    m.half = 2;
    m.elapsed = m.halfSeconds - 40;
    m.goalScorer = { team: 'home', minute: 78 };
    m.phase = PHASE.GOAL;
    m.freeze = 1.4;
    seedStats(game, 12, 7, 57);
    game.stats.goalFeed('home', 78, 3, 1);
    game.commentary.set('What a finish! The net ripples and the crowd is on its feet!');
    const fw = place(game, 'home', 'FW', 1130, 330, 0);
    if (fw) {
      fw.celebrate = 2.8;
      game.controlled = fw;
      for (const p of game.teams.home.players) p.controlled = p === fw;
    }
    place(game, 'home', 'MF', 900, 300, 0);
    place(game, 'home', 'DF', 700, 420, 0);
    place(game, 'away', 'GK', 1178, 400, Math.PI);
    place(game, 'away', 'DF', 1010, 300, Math.PI);
    game.ball.reset(PITCH.right + 12, PITCH.centerY - 10);
    game.ball.z = 0;
    game.crowd.celebrate('right');
    game.particles.burstConfetti(PITCH.right, PITCH.centerY, 110);
    game.screen = 'play';
    game.freezeWorld = true;
    return true;
  }

  if (name === 'tactics') {
    // The pause screen: formation board + live stats, 1–1 at half-time's edge.
    m.score = { home: 1, away: 1 };
    m.half = 1;
    m.elapsed = 62;
    m.phase = PHASE.PLAY;
    seedStats(game, 7, 5, 52);
    game.stats.pushFeed("GOAL 41' — 1–1", 'away');
    game.commentary.set('Level at the break — the Foxes need a second-half plan.');
    place(game, 'home', 'FW', 820, 340, 0);
    place(game, 'home', 'MF', 640, 400, 0);
    place(game, 'home', 'DF', 430, 260, 0);
    place(game, 'home', 'DF', 430, 460, 0);
    place(game, 'home', 'GK', 110, 360, 0);
    place(game, 'away', 'FW', 700, 300, Math.PI);
    place(game, 'away', 'MF', 880, 430, Math.PI);
    place(game, 'away', 'DF', 1010, 250, Math.PI);
    place(game, 'away', 'DF', 1010, 470, Math.PI);
    place(game, 'away', 'GK', 1170, 360, Math.PI);
    game.ball.reset(760, 360);
    const fw = game.teams.home.players.find((p) => p.role === 'FW');
    game.controlled = fw;
    for (const p of game.teams.home.players) p.controlled = p === fw;
    game.screen = 'paused';
    game.freezeWorld = true;
    return true;
  }

  if (name === 'end') {
    // Full-time: 3–2 to the Foxes, with the complete match report.
    m.score = { home: 3, away: 2 };
    m.half = 2;
    m.elapsed = m.halfSeconds;
    m.phase = PHASE.FULLTIME;
    m.winner = 'home';
    seedStats(game, 14, 11, 55);
    game.stats.goalFeed('home', 88, 3, 2);
    game.commentary.set('Full time! What a match at Riverside Park.');
    game.ball.reset(PITCH.centerX, PITCH.centerY);
    game.screen = 'fulltime';
    game.freezeWorld = true;
    return true;
  }

  return false;
}
