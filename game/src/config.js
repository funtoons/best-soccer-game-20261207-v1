// config.js — every tunable number for Riverside Cup, in one place.
// A 5-a-side soccer game: Ember Foxes (home, orange) vs Harbour Herons (away, teal).

export const VIEW = { w: 1280, h: 720 };

// Pitch geometry (canvas pixels, y down). Goals sit on the left/right edges.
export const PITCH = {
  left: 70,
  top: 100,
  right: 1210,
  bottom: 620,
  goalHalf: 75, // half-height of the goal mouth
  goalDepth: 30, // how far the net sticks out past the line
  centerX: 640,
  centerY: 360,
};
PITCH.w = PITCH.right - PITCH.left;
PITCH.h = PITCH.bottom - PITCH.top;

export const TEAMS = {
  home: {
    id: 'home',
    name: 'Ember Foxes',
    short: 'EMB',
    main: '#e8491d',
    dark: '#a52e0b',
    trim: '#ffd9a0',
    attackDir: 1, // attacks the right-hand goal
    town: 'Riverside',
  },
  away: {
    id: 'away',
    name: 'Harbour Herons',
    short: 'HAR',
    main: '#0e7c86',
    dark: '#06565e',
    trim: '#b8f1e8',
    attackDir: -1, // attacks the left-hand goal
    town: 'Harbour',
  },
};

// Formation spots, as fractions of the pitch measured from the team's own goal
// line toward the opponent's goal (fx), and across the pitch (fy, 0 = top).
// 5 players: 1 goalkeeper, 2 defenders, 1 midfielder, 1 forward.
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.5, num: 1 },
  { role: 'DF', fx: 0.26, fy: 0.28, num: 2 },
  { role: 'DF', fx: 0.26, fy: 0.72, num: 3 },
  { role: 'MF', fx: 0.5, fy: 0.5, num: 8 },
  { role: 'FW', fx: 0.74, fy: 0.5, num: 9 },
];

export const DIFFICULTY = {
  amateur: { label: 'Amateur', speed: 0.88, react: 0.55, shootErr: 46, press: 0.7 },
  pro: { label: 'Pro', speed: 1.0, react: 0.32, shootErr: 30, press: 1.0 },
  legend: { label: 'Legend', speed: 1.08, react: 0.18, shootErr: 18, press: 1.25 },
};

export const MATCH_LENGTHS = [
  { id: 'short', label: '2 min', seconds: 120 },
  { id: 'classic', label: '3 min', seconds: 180 },
  { id: 'full', label: '5 min', seconds: 300 },
];

// Physics + player tuning.
export const TUNE = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 235,
  sprintSpeed: 325,
  aiSpeed: 250,
  gkSpeed: 340,
  accel: 2400,
  friction: 0.92, // per-second retained velocity factor for players (via damping)
  ballFriction: 1.55, // ball rolling drag (1/s)
  ballBounce: 0.55,
  dribbleDist: 26, // ball sits this far ahead of its carrier
  dribbleMaxSpeed: 420, // above this the ball breaks free of a dribble
  passSpeed: 620,
  passLead: 0.55, // seconds of target motion to lead a pass by
  shotMinSpeed: 520,
  shotMaxSpeed: 980,
  shotChargeTime: 0.85, // hold-to-charge seconds for a full-power shot
  crossbarZ: 62, // ball must be below this to count as a goal
  tackleRange: 30,
  tackleCooldown: 0.9,
  stealChance: 0.55,
  staminaMax: 100,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 15, // per second while not sprinting
  staminaTiredBelow: 25, // below this the player is visibly gassed
  kickoffFreeze: 1.1, // seconds of "ready" before play resumes
  goalCelebrate: 2.8, // seconds the GOAL banner + crowd wave run
  outOfBoundsFreeze: 0.9,
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['Space', 'KeyJ'],
  shoot: ['KeyK', 'KeyX'],
  tackle: ['KeyL'],
  switchPlayer: ['KeyQ'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  confirm: ['Enter'],
};
