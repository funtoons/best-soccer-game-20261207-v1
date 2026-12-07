// stats.js — the numbers behind the full-time screen: shots, passes,
// possession, restarts, and the running event feed.

export class Stats {
  constructor() {
    this.reset();
  }

  reset() {
    this.shots = { home: 0, away: 0 };
    this.onTarget = { home: 0, away: 0 };
    this.passes = { home: 0, away: 0 };
    this.completedPasses = { home: 0, away: 0 };
    this.possession = { home: 0, away: 0 }; // seconds of ball control
    this.restarts = { throw: 0, corner: 0, goalkick: 0 };
    this.tackles = { home: 0, away: 0 };
    this.feed = []; // newest first, capped
    this._possTeam = null;
  }

  recordShot(team, onTarget) {
    this.shots[team]++;
    if (onTarget) this.onTarget[team]++;
  }

  recordPass(team, completed) {
    this.passes[team]++;
    if (completed) this.completedPasses[team]++;
  }

  recordTackle(team) {
    this.tackles[team]++;
  }

  recordRestart(kind, team) {
    if (this.restarts[kind] !== undefined) this.restarts[kind]++;
    this.pushFeed(`${kind.toUpperCase()} — ${team === 'home' ? 'Ember Foxes' : 'Harbour Herons'}`, team);
  }

  pushFeed(text, team) {
    this.feed.unshift({ text, team: team || null, at: Date.now() });
    if (this.feed.length > 6) this.feed.pop();
  }

  goalFeed(team, minute, scoreHome, scoreAway) {
    this.pushFeed(`GOAL ${minute}' — ${scoreHome}–${scoreAway}`, team);
  }

  // Called every frame while play runs; possession follows the ball carrier.
  update(dt, carrierTeam) {
    if (carrierTeam && this.possession[carrierTeam] !== undefined) {
      this.possession[carrierTeam] += dt;
    }
  }

  possessionPct(team) {
    const total = this.possession.home + this.possession.away;
    if (total < 1) return 50;
    return Math.round((this.possession[team] / total) * 100);
  }

  passAccuracy(team) {
    if (this.passes[team] === 0) return 100;
    return Math.round((this.completedPasses[team] / this.passes[team]) * 100);
  }
}
