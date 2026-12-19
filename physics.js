import { getMotorVoltages } from './benchScene.js';
import { workshopAudio } from './audio.js';
import { CONFIG } from './config.js';
import { getLevelConfig, getTargetWiperRatio } from './levels.js';
import { spawnComboNoteParticles, spawnHazardSparkParticles } from './particles.js';

export const TRACK_GEOMETRY = Object.freeze({
  cx: 1032,
  cy: 288,
  rx: 148,
  ry: 92,
  trackWidth: 44,
});

export const GATE_ANGLES = Object.freeze(
  Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3 + Math.PI / 6)
);

const MAX_TIMER_SECONDS = CONFIG.timer.maxSeconds;
const BASE_GATE_SCORE = CONFIG.levels.level1.gateBaseScore;
const THRUST_PER_VOLT = CONFIG.physics.thrustPerVolt;
const LINEAR_DRAG = CONFIG.physics.linearDrag;
const QUAD_DRAG = CONFIG.physics.quadDrag;
const STEER_TORQUE = CONFIG.physics.steerTorque;
const ANGULAR_DRAG = CONFIG.physics.angularDrag;

/**
 * Updates twin-motor voltage split, racing rig acceleration/drag/steering,
 * track progress, and target ratio tolerance checks.
 * @param {object} state
 * @param {number} dt
 */
export function updateTwinMotorPhysics(state, dt) {
  const rig = state.rig;
  const { voltageA: leftVoltage, voltageB: rightVoltage } = getMotorVoltages(state);

  // Bipolar wiper ratio in [-1.0, +1.0]
  const wiperBipolar = state.potValue * 2 - 1;

  // Differential voltage split: balanced load gives peak forward thrust
  const efficiency = 1 - 0.32 * Math.abs(wiperBipolar);
  const thrustAccel = (leftVoltage + rightVoltage) * THRUST_PER_VOLT * efficiency;

  // Smooth forward acceleration with linear + quadratic drag
  const dragAccel = LINEAR_DRAG * rig.speed + QUAD_DRAG * rig.speed * rig.speed;
  rig.speed = Math.max(0, rig.speed + (thrustAccel - dragAccel) * dt);

  // Trigger subtle start-moving animation when rig launches from rest
  const isMoving = rig.speed > 8;
  if (isMoving && !rig.wasMoving) {
    rig.startAnim = 1.0;
  }
  rig.wasMoving = isMoving;
  rig.startAnim = Math.max(0, (rig.startAnim || 0) - dt * 2.4);

  // Steering torque from voltage differential (Right - Left) with angular damping
  const diffRatio = (rightVoltage - leftVoltage) / Math.max(1, state.voltageTotal);
  const angAccel = diffRatio * STEER_TORQUE - ANGULAR_DRAG * rig.angularVel;
  rig.angularVel += angAccel * dt;
  rig.heading += rig.angularVel * dt;

  // Integrate velocity & position
  rig.vx = Math.cos(rig.heading) * rig.speed;
  rig.vy = Math.sin(rig.heading) * rig.speed;
  rig.x += rig.vx * dt;
  rig.y += rig.vy * dt;

  // Parametric angle on the normalized ellipse so oval turns map evenly
  const { cx, cy, rx, ry, trackWidth } = TRACK_GEOMETRY;
  const dx = rig.x - cx;
  const dy = rig.y - cy;
  const theta = Math.atan2(dy / ry, dx / rx);

  const idealX = cx + rx * Math.cos(theta);
  const idealY = cy + ry * Math.sin(theta);
  rig.lateralError = Math.hypot(rig.x - idealX, rig.y - idealY);

  // Soft track-wall containment so rig stays inside the routed bench track
  const maxOffset = trackWidth * 0.55;
  if (rig.lateralError > maxOffset) {
    const pull = (rig.lateralError - maxOffset) / rig.lateralError;
    rig.x -= (rig.x - idealX) * pull * 0.85;
    rig.y -= (rig.y - idealY) * pull * 0.85;
    rig.speed *= Math.max(0.75, 1 - dt * 2.2);
  }

  // Clockwise tangent vector of ellipse (rx*cos, ry*sin) is (-rx*sin, ry*cos)
  const tx = -rx * Math.sin(theta);
  const ty = ry * Math.cos(theta);
  const tangentLen = Math.hypot(tx, ty) || 1;
  const forwardAlongTrack = (rig.vx * tx + rig.vy * ty) / tangentLen;

  // Ramanujan-like first-order circumference approximation: PI * (rx + ry)
  const approxCircumference = Math.PI * (rx + ry);
  const targetLaps = getLevelConfig(state.level).targetLaps;
  rig.trackProgress = Math.max(
    0,
    Math.min(1, rig.trackProgress + (forwardAlongTrack * dt) / (approxCircumference * targetLaps))
  );

  state.targetValue = getTargetWiperRatio(state, theta);

  // Target ratio tolerance evaluation
  const ratioError = Math.abs(state.potValue - state.targetValue);
  rig.inTolerance = ratioError <= state.tolerance;

  if (rig.inTolerance) {
    state.stability = Math.min(1, state.stability + dt * 0.09);
    state.holdProgress = Math.min(1, state.holdProgress + dt * 0.55);
  } else {
    state.holdProgress = Math.max(0, state.holdProgress - dt * 0.65);
    const penalty = (ratioError - state.tolerance) * (state.level === 1 ? 0.24 : 0.58);
    const baseDrain = state.level === 1 ? 0.022 : 0.04;
    state.stability = Math.max(0, state.stability - (baseDrain + penalty) * dt);
  }

  // Gate crossings, combo streak, and countdown timer bonus
  evaluateGateCrossings(state, rig.lastTheta, theta, dt);
  rig.lastTheta = theta;

  // Dissonant string tension hazards & collisions
  evaluateHazardCollisions(state, dt);

  state.timeLeft = Math.max(0, state.timeLeft - dt);
}

/**
 * Computes world-space endpoints for a dissonant string hazard across half the track lane.
 * @param {{ theta: number, laneBias: number }} hazard
 * @param {{ cx: number, cy: number, rx: number, ry: number, trackWidth: number }} track
 */
export function getHazardSegment(hazard, track = TRACK_GEOMETRY) {
  const { cx, cy, rx, ry, trackWidth } = track;
  const gx = cx + rx * Math.cos(hazard.theta);
  const gy = cy + ry * Math.sin(hazard.theta);

  const nx0 = Math.cos(hazard.theta) / rx;
  const ny0 = Math.sin(hazard.theta) / ry;
  const nLen = Math.hypot(nx0, ny0) || 1;
  const nx = nx0 / nLen;
  const ny = ny0 / nLen;

  const halfW = trackWidth * 0.5;
  const bias = hazard.laneBias;
  if (Math.abs(bias) < 0.15) {
    // Sweeping through center: spans center band
    return {
      x1: gx - nx * (halfW * 0.48),
      y1: gy - ny * (halfW * 0.48),
      x2: gx + nx * (halfW * 0.48),
      y2: gy + ny * (halfW * 0.48),
      nx,
      ny,
    };
  }
  const sign = Math.sign(bias);
  const startOffset = -sign * 2;
  const endOffset = sign * halfW;

  return {
    x1: gx + nx * startOffset,
    y1: gy + ny * startOffset,
    x2: gx + nx * endOffset,
    y2: gy + ny * endOffset,
    nx,
    ny,
  };
}

function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function evaluateHazardCollisions(state, dt) {
  const rig = state.rig;
  rig.hitCooldown = Math.max(0, rig.hitCooldown - dt);
  rig.hitFlash = Math.max(0, rig.hitFlash - dt * 2.2);

  if (!state.hazards) return;

  const rigRadius = 11;
  const stringRadius = 5;

  for (const hazard of state.hazards) {
    hazard.cooldown = Math.max(0, hazard.cooldown - dt);
    hazard.hitFlash = Math.max(0, hazard.hitFlash - dt * 2.4);

    // Periodic telegraph -> armed tension cycle for Level 2 hazards (and cooldown recovery)
    if (hazard.cooldown > 0) {
      hazard.isArmed = false;
    } else if (state.level === 2) {
      const cycle = ((state.elapsed || 0) + (hazard.telegraphPhase || 0)) % CONFIG.hazards.cycleDuration;
      const tDur = CONFIG.hazards.telegraphDuration;
      hazard.isArmed = cycle >= tDur;
      hazard.telegraphRatio = cycle < tDur ? cycle / tDur : 1;
    } else {
      hazard.isArmed = true;
      hazard.telegraphRatio = 1;
    }

    // Active Level 2 hazards sweep across the direct racing line
    if (hazard.sweepSpeed > 0) {
      hazard.laneBias = Math.sin((state.elapsed || 0) * hazard.sweepSpeed + hazard.theta);
    }

    if (!hazard.isArmed || hazard.cooldown > 0 || rig.hitCooldown > 0) continue;

    const seg = getHazardSegment(hazard, TRACK_GEOMETRY);
    const dist = pointToSegmentDistance(rig.x, rig.y, seg.x1, seg.y1, seg.x2, seg.y2);

    if (dist <= rigRadius + stringRadius) {
      // Penalty effects: speed drop, knockback, timer hit, stability & combo reset
      rig.speed *= 0.42;
      rig.x -= Math.cos(rig.heading) * 14;
      rig.y -= Math.sin(rig.heading) * 14;
      rig.angularVel += -hazard.laneBias * 1.8;

      state.timeLeft = Math.max(0, state.timeLeft - CONFIG.timer.hazardPenaltySeconds);
      state.stability = Math.max(0, state.stability - 0.12);
      state.combo = 0;
      state.multiplier = 1.0;

      hazard.cooldown = CONFIG.hazards.cooldownSeconds;
      hazard.hitFlash = 1.0;
      rig.hitCooldown = CONFIG.hazards.rigHitCooldown;
      rig.hitFlash = 1.0;
      if (state.juiceEnabled) {
        state.shakeTime = 0.22;
        state.hitstopTime = 0.045;
        spawnHazardSparkParticles(state, rig.x, rig.y);
      }

      state.gateFeedback = {
        text: 'STRING SNAP!  -2.5s  SPEED DROP',
        color: '#e06458',
        ttl: 1.35,
      };
      workshopAudio.playHazardSnap(state.muted);
      break;
    }
  }
}

function normalizeAngle2Pi(angle) {
  const twoPi = Math.PI * 2;
  return ((angle % twoPi) + twoPi) % twoPi;
}

function evaluateGateCrossings(state, prevRaw, currRaw, dt) {
  // Decay transient gate flashes and feedback toast
  for (let i = 0; i < state.gateStates.length; i++) {
    if (state.gateStates[i] > 0) {
      state.gateStates[i] = Math.max(0, state.gateStates[i] - dt * 1.4);
    } else if (state.gateStates[i] < 0) {
      state.gateStates[i] = Math.min(0, state.gateStates[i] + dt * 1.4);
    }
  }

  if (state.gateFeedback) {
    state.gateFeedback.ttl -= dt;
    if (state.gateFeedback.ttl <= 0) {
      state.gateFeedback = null;
    }
  }

  const prev = normalizeAngle2Pi(prevRaw);
  const curr = normalizeAngle2Pi(currRaw);
  const forwardDelta = normalizeAngle2Pi(curr - prev);
  // Ignore stationary frames or small backward knockback (forwardDelta >= PI)
  if (forwardDelta === 0 || forwardDelta >= Math.PI) return;

  for (let i = 0; i < GATE_ANGLES.length; i++) {
    const g = normalizeAngle2Pi(GATE_ANGLES[i]);
    const crossed =
      curr >= prev
        ? prev < g && g <= curr
        : g > prev || g <= curr;

    if (!crossed) continue;

    state.gatesPassed += 1;
    if (state.rig.inTolerance) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      const lvlCfg = getLevelConfig(state.level);
      state.multiplier = Math.min(lvlCfg.maxMultiplier, 1.0 + state.combo * 0.5);

      const points = Math.round(lvlCfg.gateBaseScore * state.multiplier);
      const bonusSec =
        state.level === 2 && state.combo >= 3
          ? lvlCfg.highComboTimeBonus
          : lvlCfg.comboTimeBonus;
      state.score += points;
      state.timeLeft = Math.min(MAX_TIMER_SECONDS, state.timeLeft + bonusSec);
      state.gateStates[i] = 1.0;
      if (state.juiceEnabled) {
        state.timerFlash = 1.0;
        spawnComboNoteParticles(state, state.rig.x, state.rig.y, state.combo);
        if (state.combo >= 3) {
          state.shakeTime = Math.max(state.shakeTime, 0.08);
        }
      }
      state.gateFeedback = {
        text: `+${bonusSec.toFixed(1)}s  +${points}  (x${state.multiplier.toFixed(1)})`,
        color: '#6bd48a',
        ttl: 1.35,
      };
      workshopAudio.playGatePass(state.combo, state.muted);
    } else {
      state.combo = 0;
      state.multiplier = 1.0;
      state.gateStates[i] = -1.0;
      state.gateFeedback = {
        text: 'OFF-TARGET  —  COMBO RESET',
        color: '#e06458',
        ttl: 1.25,
      };
    }
  }
}
