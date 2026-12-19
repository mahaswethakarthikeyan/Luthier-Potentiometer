import { CanvasManager } from './src/canvas.js';
import { InputManager } from './src/input.js';
import { CONFIG } from './src/config.js';
import {
  renderGame,
  KNOB_GEOMETRY,
  RESTART_BUTTON_GEOMETRY,
  MUTE_BUTTON_GEOMETRY,
  FX_BUTTON_GEOMETRY,
  DBG_BUTTON_GEOMETRY,
  TITLE_LEVEL1_BTN,
  TITLE_LEVEL2_BTN,
  END_LEVEL1_BTN,
  END_LEVEL2_BTN,
} from './src/renderer.js';
import { getMotorVoltages, WIPER_RAIL_GEOMETRY } from './src/benchScene.js';
import { updateTwinMotorPhysics } from './src/physics.js';
import { workshopAudio } from './src/audio.js';
import { spawnFretSlideParticles, spawnLevelCompleteParticles, updateParticles } from './src/particles.js';
import { saveLevelRecord } from './src/storage.js';
import { GAME_STATES, createInitialState, setGameState } from './src/state.js';

const MAX_DT_SECONDS = CONFIG.physics.maxDtSeconds;
const DIAL_SPEED = CONFIG.wiper.slideSpeed;
const FINE_DIAL_SPEED = CONFIG.wiper.fineSlideSpeed;
const MICRO_NUDGE_STEP = CONFIG.wiper.microNudgeStep;
const MOTOR_RAD_PER_VOLT_SEC = CONFIG.physics.motorRadPerVoltSec;

class LuthierPotentiometerGame {
  /**
   * @param {HTMLCanvasElement} canvasElement
   */
  constructor(canvasElement) {
    this.canvasManager = new CanvasManager(canvasElement);
    this.input = new InputManager(this.canvasManager);
    this.state = createInitialState();

    this._rafId = 0;
    this._lastTimestamp = 0;
    this._draggingKnob = false;
    this._draggingRail = false;
    this._railDragSpan = { l: WIPER_RAIL_GEOMETRY.left, r: WIPER_RAIL_GEOMETRY.right };
    this._lastFretIndex = Math.floor(this.state.potValue * 16);

    this._tick = (timestamp) => this.loop(timestamp);
  }

  start() {
    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    cancelAnimationFrame(this._rafId);
    this.input.destroy();
    this.canvasManager.destroy();
  }

  /**
   * Main requestAnimationFrame delta-time loop.
   * @param {number} timestamp
   */
  loop(timestamp) {
    const rawDt = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    if (document.hidden) {
      this._rafId = requestAnimationFrame(this._tick);
      return;
    }
    if (rawDt > 0.001 && rawDt < 0.5) {
      const instantFps = Math.min(144, 1 / rawDt);
      this.state.fps = this.state.fps * 0.9 + instantFps * 0.1;
    }
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT_SECONDS);

    this.update(dt);

    const ctx = this.canvasManager.beginFrame();
    renderGame(ctx, this.state);

    this.input.endFrame();
    this._rafId = requestAnimationFrame(this._tick);
  }

  /**
   * Advances centralized game state for the current frame.
   * @param {number} dt
   */
  update(dt) {
    this.state.elapsed += dt;
    this.state.screenTime += dt;
    this.state.shakeTime = Math.max(0, this.state.shakeTime - dt);
    this.state.timerFlash = Math.max(0, this.state.timerFlash - dt * 2.4);
    this.state.wiperStartAnim = Math.max(0, (this.state.wiperStartAnim || 0) - dt * 3.2);
    this.state.uiPointer.x = this.input.pointer.x;
    this.state.uiPointer.y = this.input.pointer.y;
    this.state.uiPointer.down = this.input.pointer.down;
    this.state.uiPointer.draggingRail = this._draggingRail;
    this.state.uiPointer.draggingKnob = this._draggingKnob;
    updateParticles(this.state, dt);

    if (this.input.pointer.justPressed || this.input.keysJustPressed.size > 0) {
      workshopAudio.unlock();
    }

    if (this.input.wasKeyPressed('KeyM')) {
      this.toggleMute();
    }

    if (this.input.wasKeyPressed('KeyJ')) {
      this.toggleJuice();
    }

    if (this.input.wasKeyPressed('F1')) {
      this.state.debugEnabled = !this.state.debugEnabled;
      workshopAudio.playClick(this.state.muted);
    }

    if (this.state.hitstopTime > 0) {
      this.state.hitstopTime = Math.max(0, this.state.hitstopTime - dt);
      return;
    }

    this.updateMotorRotations(dt);

    const isPlaying =
      this.state.screen === GAME_STATES.LEVEL1 ||
      this.state.screen === GAME_STATES.LEVEL2;
    workshopAudio.updateMotorHum(
      this.state.potValue,
      this.state.voltageTotal,
      isPlaying,
      this.state.muted
    );

    if (this.input.wasKeyPressed('KeyR') && this.state.screen !== GAME_STATES.TITLE) {
      this.instantRestart();
      return;
    }

    switch (this.state.screen) {
      case GAME_STATES.TITLE:
        this.updateTitle();
        break;
      case GAME_STATES.LEVEL1:
      case GAME_STATES.LEVEL2:
        this.updatePlay(dt);
        break;
      case GAME_STATES.TRANSITION:
        this.updateTransition();
        break;
      case GAME_STATES.WIN:
      case GAME_STATES.LOSE:
        this.updateOutcome();
        break;
      default:
        break;
    }
  }

  updateMotorRotations(dt) {
    const { voltageA, voltageB } = getMotorVoltages(this.state);
    this.state.motorAngleA = (this.state.motorAngleA + voltageA * MOTOR_RAD_PER_VOLT_SEC * dt) % (Math.PI * 2);
    this.state.motorAngleB = (this.state.motorAngleB + voltageB * MOTOR_RAD_PER_VOLT_SEC * dt) % (Math.PI * 2);
  }

  toggleMute() {
    this.state.muted = !this.state.muted;
    if (this.state.muted) {
      workshopAudio.stopTransientAudio();
    }
  }

  toggleJuice() {
    this.state.juiceEnabled = !this.state.juiceEnabled;
    if (!this.state.juiceEnabled) {
      this.state.particles = [];
      this.state.shakeTime = 0;
      this.state.hitstopTime = 0;
      this.state.timerFlash = 0;
    }
    workshopAudio.playClick(this.state.muted);
  }

  instantRestart(targetScreen = GAME_STATES.LEVEL1) {
    this._draggingKnob = false;
    this._draggingRail = false;
    workshopAudio.stopTransientAudio();
    workshopAudio.playClick(this.state.muted);
    setGameState(this.state, targetScreen);
    this.state.score = 0;
    this.state.maxCombo = 0;
    this._lastFretIndex = Math.floor(this.state.potValue * 16);
  }

  updateTitle() {
    const px = this.input.pointer.x;
    const py = this.input.pointer.y;
    const overL1 = isInsideRect(px, py, TITLE_LEVEL1_BTN);
    const overL2 = isInsideRect(px, py, TITLE_LEVEL2_BTN);
    this.input.setCursor(overL1 || overL2 ? 'pointer' : 'default');

    if (this.input.wasKeyPressed('Digit2') || (this.input.pointer.justPressed && overL2)) {
      this.instantRestart(GAME_STATES.LEVEL2);
      return;
    }

    if (
      this.input.wasKeyPressed('Digit1') ||
      this.input.wasKeyPressed('Space') ||
      this.input.wasKeyPressed('Enter') ||
      (this.input.pointer.justPressed && overL1)
    ) {
      this.instantRestart(GAME_STATES.LEVEL1);
    }
  }

  updateTransition() {
    this.input.setCursor('default');
    const duration = this.state.transition?.duration || 1.45;
    if (this.state.screenTime >= duration) {
      setGameState(this.state, GAME_STATES.LEVEL2);
    }
  }

  updatePlay(dt) {
    const prevPot = this.state.potValue;
    this.handleDialInput(dt);

    const potVel = dt > 0 ? Math.abs(this.state.potValue - prevPot) / dt : 0;
    const wiperMoving = potVel > 0.08;
    if (wiperMoving && !this._wiperWasMoving) {
      this.state.wiperStartAnim = 1.0;
    }
    this._wiperWasMoving = wiperMoving;
    if (potVel > 1.35) {
      const { left, right } = WIPER_RAIL_GEOMETRY;
      const wiperX = left + (right - left) * this.state.potValue;
      spawnFretSlideParticles(this.state, wiperX, 610, Math.sign(this.state.potValue - prevPot));
    }

    const fretIndex = Math.min(15, Math.max(0, Math.floor(this.state.potValue * 16)));
    if (fretIndex !== this._lastFretIndex) {
      this._lastFretIndex = fretIndex;
      workshopAudio.playFretClick(fretIndex, this.state.muted);
    }

    updateTwinMotorPhysics(this.state, dt);

    if (this.state.stability <= 0) {
      this._draggingKnob = false;
      this._draggingRail = false;
      this.state.outcomeReason = `Level ${this.state.level}: critical hazard failure — stability lost.`;
      setGameState(this.state, GAME_STATES.LOSE);
      if (this.state.juiceEnabled) this.state.shakeTime = 0.28;
      return;
    }

    if (this.state.timeLeft <= 0) {
      this._draggingKnob = false;
      this._draggingRail = false;
      this.state.outcomeReason = `Level ${this.state.level} countdown timer expired.`;
      setGameState(this.state, GAME_STATES.LOSE);
      if (this.state.juiceEnabled) this.state.shakeTime = 0.24;
      return;
    }

    if (this.state.rig.trackProgress >= 1) {
      this._draggingKnob = false;
      this._draggingRail = false;
      this.state.score += Math.round(600 * this.state.stability) + this.state.level * 300;
      this.state.records = saveLevelRecord(this.state.level, this.state.score, this.state.timeLeft);
      workshopAudio.playStageClear(this.state.muted);

      if (this.state.screen === GAME_STATES.LEVEL1) {
        setGameState(this.state, GAME_STATES.TRANSITION);
      } else {
        this.state.outcomeReason = 'Both workshop track runs completed within voltage spec.';
        setGameState(this.state, GAME_STATES.WIN);
      }
      if (this.state.juiceEnabled) {
        this.state.shakeTime = 0.16;
        spawnLevelCompleteParticles(this.state, 640, 360);
      }
    }
  }

  updateOutcome() {
    const px = this.input.pointer.x;
    const py = this.input.pointer.y;
    const overRestart = isInsideRect(px, py, RESTART_BUTTON_GEOMETRY);
    const overL1 = isInsideRect(px, py, END_LEVEL1_BTN);
    const overL2 = isInsideRect(px, py, END_LEVEL2_BTN);

    this.input.setCursor(overRestart || overL1 || overL2 ? 'pointer' : 'default');

    if (this.state.screenTime < 0.2) {
      return;
    }

    if (this.input.wasKeyPressed('Escape')) {
      this._draggingKnob = false;
      this._draggingRail = false;
      setGameState(this.state, GAME_STATES.TITLE);
      return;
    }

    if (this.input.wasKeyPressed('Digit1') || (this.input.pointer.justPressed && overL1)) {
      this.instantRestart(GAME_STATES.LEVEL1);
      return;
    }

    if (this.input.wasKeyPressed('Digit2') || (this.input.pointer.justPressed && overL2)) {
      this.instantRestart(GAME_STATES.LEVEL2);
      return;
    }

    const restart =
      (this.input.pointer.justPressed && overRestart) ||
      this.input.wasKeyPressed('Space') ||
      this.input.wasKeyPressed('Enter');

    if (restart) {
      this.instantRestart(GAME_STATES.LEVEL1);
    }
  }

  handleDialInput(dt) {
    // 1. Continuous keyboard slide (A/D or Left/Right; hold Shift for fine-tune)
    let dir = 0;
    if (this.input.keysDown.has('ArrowLeft') || this.input.keysDown.has('KeyA')) dir -= 1;
    if (this.input.keysDown.has('ArrowRight') || this.input.keysDown.has('KeyD')) dir += 1;
    if (dir !== 0) {
      const speed = this.input.isShiftHeld() ? FINE_DIAL_SPEED : DIAL_SPEED;
      this.state.potValue = clamp01(this.state.potValue + dir * speed * dt);
    }

    // 2. Micro-nudge keys (Q / E)
    if (this.input.wasKeyPressed('KeyQ')) {
      this.state.potValue = clamp01(this.state.potValue - MICRO_NUDGE_STEP);
    }
    if (this.input.wasKeyPressed('KeyE')) {
      this.state.potValue = clamp01(this.state.potValue + MICRO_NUDGE_STEP);
    }

    // 3. Quick-snap presets (1 = Left 0.25, 2 or C = Center 0.50, 3 = Right 0.75)
    if (this.input.wasKeyPressed('Digit1')) {
      this.state.potValue = 0.25;
    } else if (this.input.wasKeyPressed('Digit2') || this.input.wasKeyPressed('KeyC')) {
      this.state.potValue = 0.5;
    } else if (this.input.wasKeyPressed('Digit3')) {
      this.state.potValue = 0.75;
    }

    // 4. Direct pointer/touch dragging on copper wiper rail, fret rail, or rotary knob
    const { x, y, radius, minAngle, maxAngle } = KNOB_GEOMETRY;
    const { left: railLeft, right: railRight, y1: railY1, y2: railY2 } = WIPER_RAIL_GEOMETRY;
    const px = this.input.pointer.x;
    const py = this.input.pointer.y;

    const overCopperRail =
      px >= railLeft - 34 && px <= railRight + 34 && py >= railY1 - 34 && py <= railY2 + 34;
    const overFretRail =
      px >= 316 && px <= 464 && py >= 86 && py <= 318;
    const overKnob = Math.hypot(px - x, py - y) <= radius + 42;
    const mute = MUTE_BUTTON_GEOMETRY;
    const overMute = isInsideRect(px, py, mute);
    const overFx = isInsideRect(px, py, FX_BUTTON_GEOMETRY);
    const overDbg = isInsideRect(px, py, DBG_BUTTON_GEOMETRY);

    if (this.input.pointer.justPressed) {
      if (overMute) {
        this.toggleMute();
        return;
      }
      if (overFx) {
        this.toggleJuice();
        return;
      }
      if (overDbg) {
        this.state.debugEnabled = !this.state.debugEnabled;
        workshopAudio.playClick(this.state.muted);
        return;
      }
      if (overCopperRail) {
        this._draggingRail = true;
        this._railDragSpan = { l: railLeft, r: railRight };
      } else if (overFretRail) {
        this._draggingRail = true;
        this._railDragSpan = { l: 335, r: 445 };
      } else if (overKnob) {
        this._draggingKnob = true;
      }
    }

    if (this.input.pointer.justReleased || !this.input.pointer.down) {
      this._draggingKnob = false;
      this._draggingRail = false;
    }

    if (this._draggingRail) {
      this.input.setCursor('grabbing');
      const norm = (px - this._railDragSpan.l) / Math.max(1, this._railDragSpan.r - this._railDragSpan.l);
      this.state.potValue = clamp01(norm);
    } else if (this._draggingKnob) {
      this.input.setCursor('grabbing');
      const dx = px - x;
      const dy = py - y;
      // Convert pointer angle relative to top (-PI/2) into [minAngle, maxAngle]
      let angle = Math.atan2(dy, dx) + Math.PI / 2;
      if (angle > Math.PI) angle -= Math.PI * 2;
      const norm = (angle - minAngle) / (maxAngle - minAngle);
      this.state.potValue = clamp01(norm);
    } else if (overMute || overFx || overDbg) {
      this.input.setCursor('pointer');
    } else if (overCopperRail || overFretRail || overKnob) {
      this.input.setCursor('grab');
    } else {
      this.input.setCursor('default');
    }
  }
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, value));
}

function isInsideRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

const canvas = document.getElementById('game-canvas');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game-canvas element.');
}

const game = new LuthierPotentiometerGame(canvas);
game.start();

// Expose read-only/debug hook for inspection if needed
window.__G0554_GAME__ = game;
