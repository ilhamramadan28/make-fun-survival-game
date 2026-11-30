// Emberfall Vale — sound, synthesized live with WebAudio. No audio files
// are shipped: every effect is a short oscillator or noise burst, so the
// game stays a handful of static files and plays offline.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new Ctx();
      return true;
    } catch {
      return false;
    }
  }

  tone(freq, duration, type, volume, slideTo) {
    if (!this.ensure() || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Sound is garnish: a failed blip never stops the game.
    }
  }

  noise(duration, volume, lowpass) {
    if (!this.ensure() || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(now);
    } catch {
      // Sound is garnish: a failed blip never stops the game.
    }
  }

  chop() {
    this.noise(0.08, 0.25, 900);
    this.tone(140, 0.07, 'triangle', 0.2, 70);
  }

  pickup() {
    this.tone(660, 0.09, 'sine', 0.18, 990);
  }

  craft() {
    this.tone(520, 0.08, 'square', 0.1, 780);
    setTimeout(() => this.tone(780, 0.1, 'square', 0.1, 1040), 70);
  }

  swing() {
    this.noise(0.12, 0.12, 2400);
  }

  hit() {
    this.tone(190, 0.12, 'sawtooth', 0.16, 90);
    this.noise(0.1, 0.2, 700);
  }

  hurt() {
    this.tone(110, 0.22, 'sawtooth', 0.22, 55);
  }

  eat() {
    this.tone(300, 0.07, 'sine', 0.16, 420);
    setTimeout(() => this.tone(380, 0.07, 'sine', 0.14, 500), 90);
  }

  growl() {
    this.tone(70, 0.5, 'sawtooth', 0.12, 48);
  }

  build() {
    this.noise(0.16, 0.2, 1200);
    this.tone(220, 0.14, 'triangle', 0.16, 330);
  }

  denied() {
    this.tone(160, 0.12, 'square', 0.1, 120);
  }
}
