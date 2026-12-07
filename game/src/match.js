// match.js — the match clock, halves, score, and phase state machine.
// Phases: title -> kickoff -> play -> goal -> play ... -> halftime -> play ->
// fulltime. The clock only runs during play.

import { MATCH_LENGTHS, PITCH } from './config.js';
import { formatClock, matchMinute } from './util.js';

export const PHASE = {
  TITLE: 'title',
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL: 'goal',
  RESTART: 'restart', // throw-in / corner / goal-kick freeze
  HALFTIME: 'halftime',
  FULLTIME: 'fulltime',
  PAUSED: 'paused',
};

export class Match {
  constructor(lengthId = 'classic') {
    const len = MATCH_LENGTHS.find((l) => l.id === lengthId) || MATCH_LENGTHS[1];
    this.lengthId = len.id;
    this.totalSeconds = len.seconds;
    this.halfSeconds = len.seconds / 2;
    this.reset();
  }

  reset() {
    this.score = { home: 0, away: 0 };
    this.phase = PHASE.TITLE;
    this.half = 1;
    this.elapsed = 0; // seconds played in the current half
    this.freeze = 0; // countdown for kickoff / restart / goal phases
    this.goalScorer = null; // { team, player, minute }
    this.restartInfo = null; // { kind, team, label }
    this.winner = null;
    this.events = []; // { minute, text, team } for the feed
  }

  get secondsLeftInHalf() {
    return Math.max(0, this.halfSeconds - this.elapsed);
  }

  get clockText() {
    return formatClock(this.secondsLeftInHalf);
  }

  get halfLabel() {
    return this.half === 1 ? '1ST HALF' : '2ND HALF';
  }

  get minute() {
    return matchMinute(this.elapsed + (this.half - 1) * this.halfSeconds, this.totalSeconds);
  }

  get playing() {
    return this.phase === PHASE.PLAY;
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.elapsed = 0;
    this.events = [];
    this.winner = null;
    this.phase = PHASE.KICKOFF;
    this.freeze = 1.2;
  }

  // Tick the clock. Returns 'half' / 'full' when a boundary is crossed.
  update(dt) {
    if (this.phase !== PHASE.PLAY) return null;
    this.elapsed += dt;
    if (this.elapsed >= this.halfSeconds) {
      this.elapsed = this.halfSeconds;
      if (this.half === 1) {
        this.phase = PHASE.HALFTIME;
        this.freeze = 3.0;
        return 'half';
      }
      this.phase = PHASE.FULLTIME;
      this.winner =
        this.score.home === this.score.away ? null : this.score.home > this.score.away ? 'home' : 'away';
      return 'full';
    }
    return null;
  }

  startSecondHalf() {
    this.half = 2;
    this.elapsed = 0;
    this.phase = PHASE.KICKOFF;
    this.freeze = 1.2;
  }

  goal(teamId, player) {
    this.score[teamId]++;
    this.goalScorer = { team: teamId, player, minute: this.minute };
    this.events.push({
      minute: this.minute,
      text: `GOAL ${this.minute}' — ${player ? '#' + player.num + ' ' + player.role : ''}`,
      team: teamId,
    });
    this.phase = PHASE.GOAL;
    this.freeze = 2.8;
  }

  beginRestart(info) {
    this.restartInfo = info;
    this.phase = PHASE.RESTART;
    this.freeze = 0.9;
  }

  kickoff() {
    this.phase = PHASE.KICKOFF;
    this.freeze = 1.1;
  }

  // Countdown helper for freeze phases. Returns true when the freeze ends.
  tickFreeze(dt) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return this.freeze <= 0;
    }
    return true;
  }
}
