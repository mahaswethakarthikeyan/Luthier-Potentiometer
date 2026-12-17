import { CONFIG } from './config.js';

export const LEVEL2_FRET_NODES = CONFIG.levels.level2.fretNodes;

/**
 * Returns the configuration block for the given stage number (1 or 2).
 * @param {number} level
 */
export function getLevelConfig(level) {
  return level === 2 ? CONFIG.levels.level2 : CONFIG.levels.level1;
}

/**
 * Instantiates fresh dissonant string hazard objects for the given stage.
 * @param {number} level
 */
export function createLevelHazards(level) {
  const list = level === 1 ? CONFIG.hazards.level1Intervals : CONFIG.hazards.level2Intervals;
  return list.map((h) => ({
    theta: h.theta,
    laneBias: h.laneBias,
    sweepSpeed: h.sweepSpeed || 0,
    freq: h.freq,
    tension: h.tension,
    cooldown: 0,
    hitFlash: 0,
    telegraphPhase: h.telegraphPhase || 0,
    isArmed: true,
  }));
}

/**
 * Computes the target wiper ratio for the current stage and track angle.
 * @param {{ level: number, gatesPassed: number }} state
 * @param {number} theta
 */
export function getTargetWiperRatio(state, theta) {
  if (state.level === 2) {
    return LEVEL2_FRET_NODES[state.gatesPassed % LEVEL2_FRET_NODES.length];
  }
  // Sharpest steering bias occurs at the left/right oval turns where |cos(theta)| -> 1
  const curveIntensity = Math.pow(Math.abs(Math.cos(theta)), 1.35);
  return Math.max(0.15, Math.min(0.85, 0.5 + CONFIG.levels.level1.curveBias * curveIntensity));
}
