// commentary.js — the one-line match commentary shown under the scoreboard.
// Lines are picked by event, with a little variety, and never repeat twice.

import { makeRng } from './rng.js';

const LINES = {
  goal: [
    'What a finish! The net ripples and the crowd is on its feet!',
    'Clinical! That one was always going in.',
    'The keeper had no chance — top bins!',
    'A goal out of nothing! The stadium erupts!',
  ],
  save: [
    'What a stop! The keeper keeps them in it.',
    'Denied! Brilliant hands from the goalkeeper.',
  ],
  shot: [
    'A shot! It whistles just wide.',
    'He pulls the trigger — over the bar!',
    'A powerful effort, but it sails past the post.',
  ],
  tackle: [
    'A crunching tackle wins it back!',
    'Perfectly timed — the ball is theirs again.',
  ],
  kickoff: [
    'We are underway at Riverside Park!',
    'The referee blows and we are off!',
  ],
  halftime: ['The whistle goes — that is half-time.'],
  fulltime: ['Full time! What a match at Riverside Park.'],
};

export class Commentary {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.line = 'Welcome to Riverside Park — Ember Foxes vs Harbour Herons.';
    this.shownAt = 0;
    this._lastIdx = {};
  }

  say(kind) {
    const pool = LINES[kind];
    if (!pool) return;
    let idx = Math.floor(this.rng.next() * pool.length);
    if (pool.length > 1 && idx === this._lastIdx[kind]) idx = (idx + 1) % pool.length;
    this._lastIdx[kind] = idx;
    this.line = pool[idx];
    this.shownAt = performance.now();
  }

  set(text) {
    this.line = text;
  }
}
