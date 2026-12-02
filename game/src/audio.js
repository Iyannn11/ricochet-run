// RICOCHET RUN — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// A tiny synth: oscillators for blips, filtered noise for explosions,
// and a quiet bass pulse that keeps the arcade-cabinet feel.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  shoot() { this.blip(880, 0.08, 'square', 0.12, 320); }
  bounce() { this.blip(520, 0.05, 'triangle', 0.1, 700); }
  hit() { this.blip(220, 0.07, 'sawtooth', 0.14, 90); }
  explode() { this.noise(0.28, 0.32, 900); this.blip(160, 0.25, 'sawtooth', 0.2, 40); }
  hurt() { this.noise(0.3, 0.35, 600); this.blip(140, 0.35, 'sawtooth', 0.22, 50); }
  pickup() { this.blip(660, 0.09, 'sine', 0.2); setTimeout(() => this.blip(990, 0.12, 'sine', 0.2), 70); }
  waveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this.blip(f, 0.14, 'triangle', 0.2), i * 90));
  }
  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.blip(f, 0.22, 'sawtooth', 0.18), i * 160));
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // One quiet bass note every 300 ms: a pulse, not a melody.
    // It starts on the first user gesture (startGame calls ensure()),
    // so browsers never block it as autoplay.
    const bass = [55, 55, 65.4, 49];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const f = bass[this.musicStep % bass.length];
      this.blip(f, 0.22, 'triangle', 0.07);
      this.musicStep++;
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
