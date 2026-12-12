// Procedural WebAudio: soft footsteps, rune chime, wisp sigh, gate chord, cricket ambience.
// Everything is synthesized; no audio files, no network. Starts on first user gesture.
export class LanternAudio {
  constructor() { this.ctx = null; this.muted = false; this.master = null; this.cricketTimer = 0; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
  tone(freq, dur, type = 'sine', gain = 0.15, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur, gain, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }
  footstep(sprinting) { this.noise(0.07, sprinting ? 0.10 : 0.06, 700); }
  runeChime(n) { const base = 660 + n * 165; this.tone(base, 0.5, 'sine', 0.16); this.tone(base * 1.5, 0.7, 'sine', 0.10, null, 0.07); }
  wispSigh() { this.tone(880, 0.55, 'sine', 0.12, 320); this.noise(0.4, 0.05, 1800); }
  gateOpen() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.14, null, i * 0.11)); }
  compassPing() { this.tone(1175, 0.35, 'sine', 0.10, 1568); }
  click() { this.tone(740, 0.08, 'triangle', 0.08); }
  levelFanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.13, null, i * 0.12)); }
  // Gentle cricket chirps, called from the game loop with dt.
  ambience(dt) {
    if (!this.ctx || this.muted) return;
    this.cricketTimer -= dt;
    if (this.cricketTimer <= 0) {
      this.cricketTimer = 0.8 + Math.random() * 1.6;
      const f = 4200 + Math.random() * 600;
      for (let i = 0; i < 3; i++) this.tone(f, 0.05, 'sine', 0.012, null, i * 0.09);
    }
  }
}
