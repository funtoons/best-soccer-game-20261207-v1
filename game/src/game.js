// game.js — the orchestrator: owns every system, runs the state machine,
// routes human input, and calls the renderers. One Game per page.

import { DIFFICULTY, MATCH_LENGTHS, PITCH, TEAMS, TUNE } from './config.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { Ball } from './ball.js';
import { Match, PHASE } from './match.js';
import { Stats } from './stats.js';
import { Commentary } from './commentary.js';
import { Crowd } from './crowd.js';
import { Particles } from './particles.js';
import { Brain } from './ai.js';
import { KeeperBrain } from './goalkeeper.js';
import { buildTeam, nearestOutfield } from './teams.js';
import { playPass } from './passing.js';
import { ShotCharger, takeShot } from './shooting.js';
import { lungeTackle, takePossession, tryIntercept, tryStandingSteal } from './tackling.js';
import { doKickoff, handleOutOfBounds } from './rules.js';
import { dist } from './util.js';
import { drawPitch } from './render-pitch.js';
import { drawPlayers } from './render-players.js';
import { drawBall } from './render-ball.js';
import { drawCrowd, drawGoalBanner } from './render-crowd.js';
import { drawHud } from './render-hud.js';
import { drawFullTime, drawPause, drawTitle } from './render-menus.js';
import { makeRng } from './rng.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.rng = makeRng(20261207);
    this.time = 0;
    this.ball = new Ball();
    this.match = new Match('classic');
    this.stats = new Stats();
    this.commentary = new Commentary();
    this.crowd = new Crowd();
    this.particles = new Particles();
    this.shotCharger = new ShotCharger();
    this.teams = { home: buildTeam('home'), away: buildTeam('away') };
    this.difficulty = DIFFICULTY.pro;
    this.difficultyId = 'pro';
    this.brains = { home: new Brain(this, 'home'), away: new Brain(this, 'away') };
    this.keepers = { home: new KeeperBrain(this, 'home'), away: new KeeperBrain(this, 'away') };
    this.controlled = null;
    this.menu = { difficultyIdx: 1, lengthIdx: 1 };
    this.screen = 'title'; // title | play | paused | fulltime
    this.freezeWorld = false; // screenshot mode: render the composed scene only
    this.attract = true;
    this.goalLog = []; // diagnostic: how each goal was scored
    this.diveLog = []; // diagnostic: keeper dive triggers
    this._wirePlayers();
    this._attractKickoff();
  }

  _wirePlayers() {
    for (const tid of ['home', 'away']) {
      const team = this.teams[tid];
      const other = this.teams[tid === 'home' ? 'away' : 'home'];
      for (const p of team.players) {
        p.teamAttackDir = team.attackDir;
        p.opponents = other.players;
      }
    }
  }

  // Title-screen attract mode: a live AI-vs-AI match behind the menu.
  _attractKickoff() {
    this.match.reset();
    this.match.phase = PHASE.PLAY;
    this.match.half = 1;
    this.match.elapsed = 0;
    doKickoff(this, 'home');
    this.match.phase = PHASE.PLAY;
    this.controlled = null;
  }

  startMatch() {
    const diffKeys = Object.keys(DIFFICULTY);
    this.difficultyId = diffKeys[this.menu.difficultyIdx];
    this.difficulty = DIFFICULTY[this.difficultyId];
    const lengthId = MATCH_LENGTHS[this.menu.lengthIdx].id;
    this.audio.ensure();
    this.teams = { home: buildTeam('home'), away: buildTeam('away') };
    this.brains = { home: new Brain(this, 'home'), away: new Brain(this, 'away') };
    this.keepers = { home: new KeeperBrain(this, 'home'), away: new KeeperBrain(this, 'away') };
    this._wirePlayers();
    this.ball = new Ball();
    this.match = new Match(lengthId);
    this.stats = new Stats();
    this.commentary = new Commentary();
    this.crowd = new Crowd();
    this.particles = new Particles();
    this.shotCharger = new ShotCharger();
    this.match.startMatch();
    doKickoff(this, 'home');
    this.controlled = nearestOutfield(this.teams.home, this.ball.x, this.ball.y);
    this._markControlled();
    this.screen = 'play';
    this.attract = false;
    this.commentary.say('kickoff');
    this.audio.whistle(1);
  }

  _markControlled() {
    for (const tid of ['home', 'away']) {
      for (const p of this.teams[tid].players) p.controlled = p === this.controlled;
    }
  }

  // --- human input, only while playing ------------------------------------
  _humanInput(dt) {
    const inp = this.input;
    const p = this.controlled;
    if (!p) return;
    if (inp.wasPressed('mute')) {
      const muted = this.audio.toggleMute();
      this.commentary.set(muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.');
    }
    if (inp.wasPressed('pause')) {
      this.screen = 'paused';
      this.audio.uiClick();
      return;
    }
    const mv = inp.moveVector();
    const sprint = inp.held('sprint');
    p.moveVector(mv.x, mv.y, dt, sprint);
    p.clampToPitch();
    if (p.sprinting && Math.hypot(p.vx, p.vy) > 240 && Math.random() < 0.25) {
      this.particles.grassKick(p.x, p.y + 10);
    }

    // Pass.
    if (inp.wasPressed('pass') && this.ball.carrier === p) {
      const recv = playPass(p, this.teams.home.players, this.ball, p.facing, this.audio);
      this.stats.recordPass('home', !!recv);
      if (recv) this._autoSwitch();
    }

    // Shoot: hold K to charge, release to fire. Mouse click shoots at the point.
    const click = inp.consumeClick();
    if (this.ball.carrier === p) {
      if (click) {
        const gx = p.teamAttackDir === 1 ? PITCH.right + 24 : PITCH.left - 24;
        const aim = (click.y - PITCH.centerY) / PITCH.goalHalf;
        takeShot(p, this.ball, PITCH.centerY, 26, this.rng, 0.8, Math.max(-1, Math.min(1, aim)), this.audio);
        this.stats.recordShot('home', true);
        this._autoSwitch();
      } else if (inp.wasPressed('shoot')) {
        this.shotCharger.start();
      } else if (this.shotCharger.charging && !inp.held('shoot')) {
        const { power, aim } = this.shotCharger.release();
        takeShot(p, this.ball, PITCH.centerY, 24, this.rng, power, aim, this.audio);
        this.stats.recordShot('home', true);
        this._autoSwitch();
      }
      if (this.shotCharger.charging) {
        const aimIn = (inp.held('up') ? -1 : 0) + (inp.held('down') ? 1 : 0);
        this.shotCharger.update(dt, aimIn);
      }
    } else if (this.shotCharger.charging) {
      this.shotCharger.cancel();
    }

    // Tackle lunge.
    if (inp.wasPressed('tackle')) {
      if (lungeTackle(p, this.ball, this.rng, this.audio)) {
        this.stats.recordTackle('home');
      }
    }

    // Manual switch.
    if (inp.wasPressed('switchPlayer')) this._manualSwitch();
  }

  _autoSwitch() {
    const next = nearestOutfield(this.teams.home, this.ball.x, this.ball.y);
    if (next && next !== this.controlled) {
      this.controlled = next;
      this._markControlled();
    }
  }

  // Switch control when possession changes or the ball goes loose and another
  // teammate is clearly closer.
  _maybeAutoSwitch() {
    if (!this.controlled || this.attract) return;
    const next = nearestOutfield(this.teams.home, this.ball.x, this.ball.y);
    if (!next || next === this.controlled) return;
    const dCur = dist(this.controlled.x, this.controlled.y, this.ball.x, this.ball.y);
    const dNext = dist(next.x, next.y, this.ball.x, this.ball.y);
    if (this.ball.carrier && this.ball.carrier.team === 'away') {
      if (dNext < dCur - 40) {
        this.controlled = next;
        this._markControlled();
      }
    } else if (!this.ball.carrier && dNext < dCur - 90) {
      this.controlled = next;
      this._markControlled();
    }
  }

  _manualSwitch() {
    const cands = this.teams.home.players.filter((p) => p.role !== 'GK' && p !== this.controlled);
    cands.sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y));
    if (cands.length) {
      this.controlled = cands[0];
      this._markControlled();
      this.audio.uiClick();
    }
  }

  // --- per-frame update ----------------------------------------------------
  update(dt) {
    this.time += dt;
    if (this.freezeWorld) {
      this.crowd.update(dt);
      this.particles.update(dt);
      return;
    }

    // Menus.
    if (this.screen === 'title') {
      this._titleInput();
      this._simulate(dt, true);
      return;
    }
    if (this.screen === 'paused') {
      if (this.input.wasPressed('pause') || this.input.wasPressed('confirm')) {
        this.screen = 'play';
      }
      if (this.input.wasPressed('shoot') || this.input.down.has('KeyR')) this.startMatch();
      if (this.input.down.has('KeyT')) {
        this.screen = 'title';
        this.attract = true;
        this._attractKickoff();
      }
      this.input.endFrame();
      return;
    }
    if (this.screen === 'fulltime') {
      if (this.input.down.has('KeyR')) this.startMatch();
      if (this.input.down.has('KeyT')) {
        this.screen = 'title';
        this.attract = true;
        this._attractKickoff();
      }
      this.input.endFrame();
      return;
    }

    // In-match phases.
    const m = this.match;
    if (m.phase === PHASE.KICKOFF || m.phase === PHASE.GOAL || m.phase === PHASE.RESTART) {
      if (m.tickFreeze(dt)) {
        if (m.phase === PHASE.GOAL) {
          doKickoff(this, m.goalScorer && m.goalScorer.team === 'home' ? 'away' : 'home');
        } else {
          m.phase = PHASE.PLAY;
        }
      }
      this._simulate(dt, false, true); // players hold still-ish, ball frozen
      this.input.endFrame();
      return;
    }
    if (m.phase === PHASE.HALFTIME) {
      if (m.tickFreeze(dt)) {
        m.startSecondHalf();
        doKickoff(this, 'away');
      }
      this._simulate(dt, false, true);
      this.input.endFrame();
      return;
    }
    if (m.phase === PHASE.FULLTIME) {
      this.screen = 'fulltime';
      this.input.endFrame();
      return;
    }
    if (m.phase === PHASE.TITLE) return;

    // PLAY.
    const boundary = m.update(dt);
    if (boundary === 'half') {
      this.audio.whistle(2);
      this.commentary.say('halftime');
      this.input.endFrame();
      return;
    }
    if (boundary === 'full') {
      this.audio.fullTimeWhistle();
      this.commentary.say('fulltime');
      this.screen = 'fulltime';
      this.input.endFrame();
      return;
    }
    this._humanInput(dt);
    if (this.screen !== 'play') {
      this.input.endFrame();
      return;
    }
    this._simulate(dt, false, false);
    this._maybeAutoSwitch();
    this.input.endFrame();
  }

  _titleInput() {
    const inp = this.input;
    const diffKeys = Object.keys(DIFFICULTY);
    if (inp.wasPressed('left')) {
      this.menu.difficultyIdx = (this.menu.difficultyIdx + diffKeys.length - 1) % diffKeys.length;
      this.audio.uiClick();
    }
    if (inp.wasPressed('right')) {
      this.menu.difficultyIdx = (this.menu.difficultyIdx + 1) % diffKeys.length;
      this.audio.uiClick();
    }
    if (inp.wasPressed('up')) {
      this.menu.lengthIdx = (this.menu.lengthIdx + MATCH_LENGTHS.length - 1) % MATCH_LENGTHS.length;
      this.audio.uiClick();
    }
    if (inp.wasPressed('down')) {
      this.menu.lengthIdx = (this.menu.lengthIdx + 1) % MATCH_LENGTHS.length;
      this.audio.uiClick();
    }
    const click = inp.consumeClick();
    const onButton = click && click.x > 490 && click.x < 790 && click.y > 542 && click.y < 590;
    if (inp.wasPressed('confirm') || onButton) this.startMatch();
    if (inp.wasPressed('mute')) this.audio.toggleMute();
  }

  // Simulate one step of the world. `attract` runs both teams on AI.
  // `frozen` keeps players near their anchors (kickoff / goal / restart pauses).
  _simulate(dt, attract, frozen) {
    const g = this;
    const ball = g.ball;

    if (!frozen) {
      // AI brains.
      if (attract) {
        g.brains.home.update(dt);
        g.brains.away.update(dt);
      } else {
        // Home AI runs for everyone except the controlled player.
        g.brains.home.update(dt);
        g.brains.away.update(dt);
      }
      g.keepers.home.update(dt);
      g.keepers.away.update(dt);

      // Ball pickup: a slow loose ball at a player's feet is controlled.
      // Goalkeepers get a wider trap radius and may catch fast shots:
      // they stop shots, not just balls.
      if (!ball.carrier && ball.noTouch <= 0 && ball.z < 30 && ball.speed() < 700) {
        let best = null;
        let bestD = Infinity;
        for (const tid of ['home', 'away']) {
          for (const p of g.teams[tid].players) {
            const limit = p.role === 'GK' ? 700 : 400;
            if (ball.speed() >= limit) continue;
            const reach = TUNE.playerRadius + TUNE.ballRadius + (p.role === 'GK' ? 16 : 6);
            const d = dist(p.x, p.y, ball.x, ball.y);
            if (d < reach && d < bestD) {
              bestD = d;
              best = p;
            }
          }
        }
        if (best) {
          const wasShot = ball.speed() > 320;
          takePossession(best, ball);
          if (wasShot && best.role === 'GK') {
            g.commentary.say('save');
            g.audio.bounce();
          }
        }
      }

      // Standing steals + interceptions.
      if (ball.carrier) {
        for (const tid of ['home', 'away']) {
          for (const p of g.teams[tid].players) {
            if (p === ball.carrier) continue;
            if (tryStandingSteal(p, ball, g.rng)) {
              g.stats.recordTackle(p.team);
              if (p.team === 'home') g._autoSwitch();
            }
          }
        }
      } else {
        for (const tid of ['home', 'away']) {
          for (const p of g.teams[tid].players) {
            if (tryIntercept(p, ball) && p.team === 'home') g._autoSwitch();
          }
        }
      }

      // Keep everyone on the pitch.
      for (const tid of ['home', 'away']) {
        for (const p of g.teams[tid].players) p.clampToPitch();
      }
    }

    ball.update(dt);
    ball.clampToPitch();
    g.stats.update(dt, ball.carrier ? ball.carrier.team : null);
    g.crowd.update(dt);
    g.particles.update(dt);
    g.audio.setExcitement(g.crowd.excitement);

    if (frozen) return;

    // Goal? The ball crossed a goal line inside the mouth, below the bar.
    // A ball CARRIED across the line only counts when its carrier is on the
    // attacking team for that goal: a keeper smothering a shot at his own
    // line holds the ball, he does not score an own goal by catching it.
    const goalSide = ball.bounceWalls();
    if (goalSide) {
      const attackingTeam = goalSide === 'goal-right' ? 'home' : 'away';
      if (ball.carrier && ball.carrier.team !== attackingTeam) {
        // Defender holding the ball on his own line: no goal, play on.
        // Nudge the ball back inside so it never sits in the net.
        ball.x = goalSide === 'goal-right' ? PITCH.right - 2 : PITCH.left + 2;
        return;
      }
      if (attract) {
        // Title-screen game: celebrate and restart, no score kept.
        const side = goalSide === 'goal-right' ? 'right' : 'left';
        this.crowd.celebrate(side);
        this.particles.burstConfetti(side === 'right' ? PITCH.right : PITCH.left, PITCH.centerY, 60);
        doKickoff(this, goalSide === 'goal-right' ? 'away' : 'home');
        this.match.phase = PHASE.PLAY;
        return;
      }
      const scoringTeam = goalSide === 'goal-right' ? 'home' : 'away';
      const shooter = g._lastShooter(scoringTeam);
      g._onGoal(scoringTeam, shooter, goalSide);
      return;
    }

    // A ball flying over the bar inside the mouth is not a goal: mark it so
    // the restart below gives a goal kick or a corner when it lands.
    if (ball.z >= TUNE.crossbarZ) {
      const inMouth =
        ball.y > PITCH.centerY - PITCH.goalHalf && ball.y < PITCH.centerY + PITCH.goalHalf;
      if ((ball.x < PITCH.left || ball.x > PITCH.right) && inMouth) ball.overBar = true;
    }

    // Out of bounds anywhere else.
    if (ball.z === 0) handleOutOfBounds(g);
  }

  _lastShooter(teamId) {
    // The scorer is the team's forward-most outfield player near the ball's line.
    const team = this.teams[teamId];
    let best = null;
    let bestD = Infinity;
    for (const p of team.players) {
      if (p.role === 'GK') continue;
      const d = Math.abs(p.x - this.ball.x) + Math.abs(p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  _onGoal(teamId, scorer, goalSide) {
    const m = this.match;
    const side = goalSide === 'goal-right' ? 'right' : 'left';
    const goalX = side === 'right' ? PITCH.right : PITCH.left;
    // Diagnostic: how the goal happened (shot / dribble / pass / loose).
    this.goalLog.push({
      team: teamId,
      minute: m.minute,
      carrier: this.ball.carrier ? this.ball.carrier.team + '#' + this.ball.carrier.role : null,
      ballSpeed: Math.round(this.ball.speed()),
      lastTouch: this.ball.lastTouch,
      keeper: (() => {
        const gk = this.teams[teamId === 'home' ? 'away' : 'home'].players.find((p) => p.role === 'GK');
        return gk ? [Math.round(gk.x), Math.round(gk.y)] : null;
      })(),
      ball: [Math.round(this.ball.x), Math.round(this.ball.y)],
    });
    m.goal(teamId, scorer);
    this.stats.goalFeed(teamId, m.minute, m.score.home, m.score.away);
    this.crowd.celebrate(side);
    this.particles.burstConfetti(goalX, PITCH.centerY, 110);
    this.particles.netRipple(goalX, PITCH.centerY);
    this.audio.goalCheer();
    this.commentary.say('goal');
    if (scorer) scorer.celebrate = 2.8;
    for (const p of this.teams[teamId].players) {
      if (p !== scorer && Math.random() < 0.5) p.celebrate = 2.0;
    }
  }

  // --- render ---------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1280, 720);
    drawCrowd(ctx, this.crowd, this.time);
    drawPitch(ctx, this.time);
    this.particles.draw(ctx);
    drawPlayers(ctx, this, this.time);
    drawBall(ctx, this.ball);
    drawGoalBanner(ctx, this, this.time);
    if (this.screen !== 'title') drawHud(ctx, this, this.time);
    if (this.screen === 'title') drawTitle(ctx, this, this.time);
    if (this.screen === 'paused') drawPause(ctx, this);
    if (this.screen === 'fulltime') drawFullTime(ctx, this);
  }
}
