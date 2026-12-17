/**
 * Centralized tuning constants for G0554: Luthier Potentiometer.
 */
export const CONFIG = Object.freeze({
  wiper: Object.freeze({
    slideSpeed: 0.68,
    fineSlideSpeed: 0.22,
    microNudgeStep: 0.025,
  }),
  physics: Object.freeze({
    maxDtSeconds: 0.05,
    motorRadPerVoltSec: 1.05,
    thrustPerVolt: 13.5,
    linearDrag: 1.45,
    quadDrag: 0.0022,
    steerTorque: 7.8,
    angularDrag: 4.2,
  }),
  timer: Object.freeze({
    maxSeconds: 60.0,
    hazardPenaltySeconds: 2.5,
  }),
  levels: Object.freeze({
    level1: Object.freeze({
      voltageTotal: 11.0,
      tolerance: 0.16,
      baseTimer: 36.0,
      comboTimeBonus: 2.0,
      gateBaseScore: 120,
      maxMultiplier: 5.0,
      targetLaps: 1.0,
      curveBias: 0.14,
    }),
    level2: Object.freeze({
      voltageTotal: 18.0,
      tolerance: 0.085,
      baseTimer: 34.0,
      comboTimeBonus: 1.5,
      highComboTimeBonus: 2.2,
      gateBaseScore: 180,
      maxMultiplier: 6.0,
      targetLaps: 1.5,
      fretNodes: Object.freeze([0.24, 0.78, 0.28, 0.74, 0.22, 0.80, 0.34, 0.72, 0.50]),
    }),
  }),
  hazards: Object.freeze({
    telegraphDuration: 0.85,
    cycleDuration: 3.4,
    cooldownSeconds: 1.1,
    rigHitCooldown: 0.75,
    level1Intervals: Object.freeze([
      Object.freeze({ theta: Math.PI * 1.35, laneBias: 1, sweepSpeed: 0, freq: 14, tension: 0.55 }),
    ]),
    level2Intervals: Object.freeze([
      Object.freeze({ theta: Math.PI * 0.78, laneBias: 1, sweepSpeed: 1.6, freq: 20, tension: 0.84, telegraphPhase: 0.0 }),
      Object.freeze({ theta: Math.PI * 1.18, laneBias: -1, sweepSpeed: 2.0, freq: 24, tension: 0.90, telegraphPhase: 1.2 }),
      Object.freeze({ theta: Math.PI * 1.58, laneBias: 1, sweepSpeed: 2.2, freq: 27, tension: 0.94, telegraphPhase: 2.4 }),
      Object.freeze({ theta: Math.PI * 1.94, laneBias: -1, sweepSpeed: 1.8, freq: 29, tension: 0.98, telegraphPhase: 3.6 }),
    ]),
  }),
});
