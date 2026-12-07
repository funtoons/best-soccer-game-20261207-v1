// main.js — bootstrap: canvas scaling, the fixed-timestep loop, and the
// ?shot=cover|goal|tactics|end screenshot mode used to take the entry shots.

import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game; // exposed for headless play-testing only

// Surface errors visibly (and in the title, so a headless run can see them).
window.addEventListener('error', (e) => {
  document.title = 'ERROR: ' + e.message;
  const el = document.getElementById('error');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'Error: ' + e.message;
  }
});

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = Math.floor(1280 * scale) + 'px';
  canvas.style.height = Math.floor(720 * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

// Screenshot mode: ?shot=cover&seed=1 composes one deterministic scene.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const ok = applyShot(game, shot);
  document.title = ok ? 'SHOT:' + shot : 'SHOT:unknown';
} else {
  document.title = 'Riverside Cup';
}

// Fixed timestep: 60 updates a second, at most 5 catch-up steps per frame.
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += elapsed;
  let n = 0;
  while (acc >= STEP && n < 5) {
    game.update(STEP);
    acc -= STEP;
    n++;
  }
  if (n === 5) acc = 0;
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
