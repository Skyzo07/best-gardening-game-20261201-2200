// audio.js — every sound Moonpetal Garden makes, synthesised live with
// WebAudio. No audio files, no network: soft plucks, splashes and chimes
// built from oscillators and filtered noise.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.25;
    return this.muted;
  }

  // One short tone: a sine or triangle blip with a quick decay.
  tone(freq, dur, type = 'sine', vol = 0.5, when = 0) {
    if (!this.ensure() || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Filtered noise burst: the splash of the watering can.
  splash(dur = 0.35) {
    if (!this.ensure() || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  plant() {
    this.tone(220, 0.12, 'triangle', 0.4);
    this.tone(330, 0.14, 'sine', 0.3, 0.05);
  }

  water() {
    this.splash(0.3);
    this.tone(520, 0.1, 'sine', 0.15, 0.08);
  }

  harvest() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.4, i * 0.07));
  }

  coin() {
    this.tone(988, 0.1, 'sine', 0.35);
    this.tone(1319, 0.18, 'sine', 0.3, 0.07);
  }

  error() {
    this.tone(160, 0.16, 'square', 0.18);
  }

  dayEnd() {
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.35, i * 0.1));
  }

  rain() {
    this.splash(0.6);
  }

  wilt() {
    this.tone(220, 0.3, 'sawtooth', 0.12);
    this.tone(147, 0.4, 'sawtooth', 0.1, 0.12);
  }

  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.4, i * 0.12));
  }

  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.32, 'sine', 0.3, i * 0.14));
  }
}
