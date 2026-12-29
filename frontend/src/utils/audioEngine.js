/**
 * Lightweight Web Audio API synthesizer for organic meditation sounds.
 * Produces warm wooden Rudraksha clicks, singing bowl completion chords,
 * and gentle goal chimes without relying on external audio files.
 */
class AudioEngine {
  constructor() {
    this.ctx = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  playBeadClick(beadNumber = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Subtle warm wooden resonance body
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      // Gently shift pitch slightly on milestone beads (27, 54, 81)
      const isQuarter = beadNumber > 0 && beadNumber % 27 === 0 && beadNumber < 108;
      const baseFreq = isQuarter ? 528 : 265 + ((beadNumber % 6) - 3) * 6;

      osc.type = isQuarter ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.045);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(isQuarter ? 0.14 : 0.11, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isQuarter ? 0.35 : 0.09));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isQuarter ? 0.38 : 0.1));

      // Tiny dry wooden contact transient
      const bufferSize = Math.floor(ctx.sampleRate * 0.025);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 2.6;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  playMalaComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // Serene Himalayan singing-bowl harmonic partials (D3 fundamental)
      const partials = [
        { freq: 146.83, amp: 0.14, decay: 4.2 },
        { freq: 148.2, amp: 0.08, decay: 3.8 }, // soft beating warmth
        { freq: 293.66, amp: 0.09, decay: 3.2 },
        { freq: 440.0, amp: 0.06, decay: 2.6 },
        { freq: 587.33, amp: 0.035, decay: 2.1 },
      ];

      partials.forEach(({ freq, amp, decay }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + decay + 0.1);
      });
    } catch {
      // Ignore audio errors
    }
  }

  playGoalComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.45);
      });
    } catch {
      // Ignore audio errors
    }
  }
}

export const audioEngine = new AudioEngine();
