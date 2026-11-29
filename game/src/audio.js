// audio.js — tiny synthesised sound effects for Tumbleworks.
// No audio files: every sound is an oscillator or filtered noise burst made with
// the Web Audio API, created only after the player's first gesture.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThunk = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  blip(freq, dur, type = 'sine', gain = 0.12) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  thunk(strength) {
    if (!this.ctx || !this.enabled) return;
    const now = Date.now();
    if (now - this.lastThunk < 70) return;
    this.lastThunk = now;
    const t = this.ctx.currentTime;
    const dur = 0.09 + Math.min(0.12, strength * 0.008);
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300 + Math.min(900, strength * 40), t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.3, 0.06 + strength * 0.012), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  pop() {
    this.blip(520, 0.08, 'triangle', 0.1);
    this.blip(780, 0.06, 'sine', 0.07);
  }

  crack() {
    this.blip(180, 0.12, 'sawtooth', 0.12);
    this.blip(90, 0.16, 'square', 0.08);
  }

  win() {
    if (!this.ctx || !this.enabled) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'triangle', 0.14), i * 110);
    });
  }
}
