import { loadRecords } from './storage.js';
import { CONFIG } from './config.js';
import { LEVEL2_FRET_NODES, createLevelHazards, getLevelConfig } from './levels.js';

export { LEVEL2_FRET_NODES };

/**
 * Centralized game states for G0554: Luthier Potentiometer.
 */
export const GAME_STATES = Object.freeze({
  TITLE: 'title',
  LEVEL1: 'level1',
  TRANSITION: 'transition',
  LEVEL2: 'level2',
  WIN: 'win',
  LOSE: 'lose',
});

/**
 * Logical coordinate space for all rendering and hit-testing.
 */
export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

/**
 * Creates a fresh centralized game state object.
 */
export function createInitialState() {
  return {
    screen: GAME_STATES.TITLE,
    elapsed: 0,
    screenTime: 0,
    level: 1,
    potValue: 0.5,       // Normalized 0..1 potentiometer dial position
    targetValue: 0.72,   // Normalized 0..1 target resistance/tone point
    tolerance: 0.04,     // Allowed error window
    stability: 1.0,      // 0..1 health/integrity meter
    holdProgress: 0,     // 0..1 lock-in progress when within tolerance
    voltageTotal: 12.0,  // Total DC bus voltage split across twin motors
    motorAngleA: 0,      // Radians for left/primary drive motor
    motorAngleB: 0,      // Radians for right/secondary drive motor
    timeLeft: 32.0,      // Countdown timer in seconds
    combo: 0,            // Current on-target gate streak
    maxCombo: 0,         // Best combo streak in the run
    multiplier: 1.0,     // Current score multiplier
    gatesPassed: 0,
    gateStates: [0, 0, 0, 0, 0, 0], // Transient flash state per gate (+1 good, -1 miss)
    gateFeedback: null,  // { text: string, color: string, ttl: number }
    hazards: createLevelHazards(1),
    rig: createInitialRig(),
    records: loadRecords(),
    transition: { nextScreen: GAME_STATES.LEVEL2, duration: 1.4, stageScore: 0 },
    juiceEnabled: true,
    debugEnabled: false,
    fps: 60,
    shakeTime: 0,
    hitstopTime: 0,
    timerFlash: 0,
    particles: [],
    uiPointer: { x: -1, y: -1, down: false, draggingRail: false, draggingKnob: false },
    wiperStartAnim: 0,
    muted: false,
    score: 0,
    outcomeReason: '',
  };
}

function createInitialRig() {
  return {
    x: 1032,
    y: 380,
    vx: 0,
    vy: 0,
    heading: -Math.PI,   // Facing left along bottom straightaway
    speed: 0,
    angularVel: 0,
    trackProgress: 0,    // 0..1 lap/run completion
    lateralError: 0,     // Distance from ideal track centerline
    lastTheta: Math.PI / 2,
    hitCooldown: 0,
    hitFlash: 0,
    startAnim: 0,
    wasMoving: false,
    inTolerance: true,
  };
}

/**
 * Transitions the centralized state to a new screen and resets screen-local timers.
 * @param {ReturnType<createInitialState>} state
 * @param {string} nextScreen
 */
export function setGameState(state, nextScreen) {
  if (!Object.values(GAME_STATES).includes(nextScreen)) {
    throw new Error(`Invalid game state: ${nextScreen}`);
  }

  state.screen = nextScreen;
  state.screenTime = 0;
  state.holdProgress = 0;
  state.shakeTime = 0;
  state.hitstopTime = 0;
  state.timerFlash = 0;
  state.particles = [];

  if (nextScreen === GAME_STATES.TITLE) {
    state.level = 1;
    state.potValue = 0.5;
    state.targetValue = 0.5;
    state.tolerance = 0.14;
    state.stability = 1.0;
    state.voltageTotal = 12.0;
    state.timeLeft = 32.0;
    state.combo = 0;
    state.maxCombo = 0;
    state.multiplier = 1.0;
    state.gatesPassed = 0;
    state.gateStates = [0, 0, 0, 0, 0, 0];
    state.gateFeedback = null;
    state.hazards = createLevelHazards(1);
    state.rig = createInitialRig();
    state.score = 0;
    state.outcomeReason = '';
  } else if (nextScreen === GAME_STATES.LEVEL1) {
    const cfg = getLevelConfig(1);
    state.level = 1;
    state.potValue = 0.5;
    state.targetValue = 0.5;
    state.tolerance = cfg.tolerance;
    state.stability = 1.0;
    state.voltageTotal = cfg.voltageTotal;
    state.motorAngleA = 0;
    state.motorAngleB = 0;
    state.timeLeft = cfg.baseTimer;
    state.combo = 0;
    state.maxCombo = 0;
    state.multiplier = 1.0;
    state.gatesPassed = 0;
    state.gateStates = [0, 0, 0, 0, 0, 0];
    state.gateFeedback = {
      text: 'STAGE 1 / 2  —  GUIDED WORKSHOP',
      color: '#6bd48a',
      ttl: 2.0,
    };
    state.hazards = createLevelHazards(1);
    state.rig = createInitialRig();
    state.score = 0;
    state.outcomeReason = '';
  } else if (nextScreen === GAME_STATES.TRANSITION) {
    state.transition = {
      nextScreen: GAME_STATES.LEVEL2,
      duration: 1.45,
      stageScore: state.score,
    };
  } else if (nextScreen === GAME_STATES.LEVEL2) {
    const cfg = getLevelConfig(2);
    state.level = 2;
    state.potValue = 0.5;
    state.targetValue = LEVEL2_FRET_NODES[0];
    state.tolerance = cfg.tolerance;
    state.stability = 1.0;
    state.voltageTotal = cfg.voltageTotal;
    state.timeLeft = cfg.baseTimer;
    state.combo = 0;
    state.multiplier = 1.0;
    state.gatesPassed = 0;
    state.gateStates = [0, 0, 0, 0, 0, 0];
    state.gateFeedback = {
      text: 'STAGE 2 / 2  —  MULTI-NODE GAUNTLET',
      color: '#d4a853',
      ttl: 2.2,
    };
    state.hazards = createLevelHazards(2);
    state.rig = createInitialRig();
    state.outcomeReason = '';
  }
}
