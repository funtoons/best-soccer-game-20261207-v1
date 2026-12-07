// audio.js — all sound is synthesised with WebAudio. No audio files, no network.
// Kick thump, whistle, goal cheer (filtered noise), UI blips and a low crowd bed.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._crowdGain = null;
    this._crowdSrc = null;
  }

  // Must be called from a user gesture at least once.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this._startCrowdBed();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this._crowdGain) this._crowdGain.gain.value = this.muted ? 0 : 0.035;
    return this.muted;
  }

  _now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, q) {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  kick(power = 0.6) {
    this._tone(150, 0.12, 'sine', 0.5 * power + 0.15, 55);
    this._noise(0.05, 0.12, 900, 1);
  }

  pass() {
    this._tone(220, 0.07, 'triangle', 0.18, 320);
  }

  bounce() {
    this._tone(180, 0.06, 'sine', 0.12, 120);
  }

  uiClick() {
    this._tone(660, 0.06, 'square', 0.08, 880);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      const at = i * 0.28;
      setTimeout(() => this._tone(2350, 0.22, 'square', 0.09, 2350), at * 1000);
    }
  }

  fullTimeWhistle() {
    this.whistle(3);
  }

  // A goal: rising cheer noise + a short horn.
  goalCheer() {
    this._noise(1.6, 0.5, 1100, 0.6);
    this._tone(392, 0.7, 'sawtooth', 0.1, 523);
    this._tone(523, 0.7, 'sawtooth', 0.08, 659);
  }

  // Low crowd bed that swells with excitement 0..1.
  _startCrowdBed() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.035;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start();
    this._crowdSrc = src;
    this._crowdGain = g;
  }

  setExcitement(level) {
    if (this._crowdGain && !this.muted) {
      this._crowdGain.gain.value = 0.02 + level * 0.06;
    }
  }
}
