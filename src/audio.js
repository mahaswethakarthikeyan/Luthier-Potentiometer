/**
 * Procedural Web Audio API soundscape for G0554: Luthier Potentiometer.
 * Safely unlocks on first user interaction, respects state.muted,
 * and synthesizes fret clicks, motor balance harmonics, combo chimes,
 * and dissonant detuned string buzzes.
 */
const COMBO_SCALE_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

class WorkshopAudio {
  constructor() {
    this._ctx = null;
    this._motorOscA = null;
    this._motorOscB = null;
    this._motorGain = null;
    this._activeNodes = new Set();
  }

  _ensureContext() {
    if (this._ctx) return this._ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this._ctx = new AudioCtx();
    return this._ctx;
  }

  /**
   * Safely unlocks/resumes the AudioContext on first user gesture.
   */
  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  _ensureMotorHum(ctx) {
    if (this._motorGain) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(140, ctx.currentTime);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(210, ctx.currentTime);

    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.35, ctx.currentTime);

    oscA.connect(gain);
    oscB.connect(gainB);
    gainB.connect(gain);
    gain.connect(ctx.destination);

    oscA.start();
    oscB.start();

    this._motorOscA = oscA;
    this._motorOscB = oscB;
    this._motorGain = gain;
  }

  /**
   * Updates continuous subtle harmonic pitch shifts matching twin-motor balance.
   * @param {number} potValue
   * @param {number} voltageTotal
   * @param {boolean} active
   * @param {boolean} muted
   */
  updateMotorHum(potValue, voltageTotal, active, muted) {
    const ctx = this._ctx;
    if (!ctx || ctx.state !== 'running') return;

    this._ensureMotorHum(ctx);
    const now = ctx.currentTime;

    if (!active || muted) {
      this._motorGain.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }

    const vScale = voltageTotal / 12.0;
    const freqA = (105 + (1 - potValue) * 95) * (0.9 + 0.1 * vScale);
    const freqB = (155 + potValue * 115) * (0.9 + 0.1 * vScale);

    this._motorOscA.frequency.setTargetAtTime(freqA, now, 0.05);
    this._motorOscB.frequency.setTargetAtTime(freqB, now, 0.05);
    this._motorGain.gain.setTargetAtTime(0.014, now, 0.06);
  }

  /**
   * Immediately stops and disconnects all transient scheduled oscillators/gains (e.g. on restart).
   */
  stopTransientAudio() {
    for (const entry of this._activeNodes) {
      try {
        entry.osc.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        entry.osc.disconnect();
        entry.gain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this._activeNodes.clear();
  }

  _trackNode(osc, gain) {
    const entry = { osc, gain };
    this._activeNodes.add(entry);
    osc.onended = () => {
      this._activeNodes.delete(entry);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  playTone(freq, duration, type = 'triangle', gainPeak = 0.06, muted = false, delay = 0) {
    if (muted) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    this._trackNode(osc, gain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /**
   * Subtle acoustic fret click as the wiper crosses fret positions.
   */
  playFretClick(fretIndex, muted) {
    if (muted) return;
    const freq = 580 + fretIndex * 26;
    this.playTone(freq, 0.028, 'triangle', 0.028, muted);
  }

  /**
   * Pleasant ascending chord/chime escalation on combo chains.
   */
  playGatePass(combo, muted) {
    if (muted) return;
    const idx = Math.min(COMBO_SCALE_HZ.length - 1, Math.max(0, combo - 1));
    const root = COMBO_SCALE_HZ[idx];
    this.playTone(root, 0.18, 'triangle', 0.055, muted, 0);
    this.playTone(root * 1.5, 0.22, 'sine', 0.038, muted, 0.03);
    if (combo >= 3) {
      this.playTone(root * 2, 0.25, 'sine', 0.032, muted, 0.06);
    }
  }

  /**
   * Dissonant detuned string buzz on tension hazard collision.
   */
  playHazardSnap(muted) {
    if (muted) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    gain.connect(ctx.destination);

    // Two detuned oscillators create beating dissonance
    [110, 118.5, 169].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + 0.3);
      osc.connect(gain);
      this._trackNode(osc, gain);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  playStageClear(muted) {
    if (muted) return;
    this.playTone(392.0, 0.16, 'triangle', 0.055, muted, 0);
    this.playTone(493.88, 0.18, 'triangle', 0.055, muted, 0.07);
    this.playTone(587.33, 0.26, 'triangle', 0.06, muted, 0.14);
  }

  playClick(muted) {
    this.playTone(520, 0.05, 'sine', 0.04, muted);
  }
}

export const workshopAudio = new WorkshopAudio();
