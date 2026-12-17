import { GAME_STATES } from './state.js';
import { drawWorkshopBenchScene, drawWorkshopTrackAndRig } from './benchScene.js';
import { TRACK_GEOMETRY } from './physics.js';
import { drawParticles } from './particles.js';
import {
  PALETTE,
  FONT_UI,
  drawPanel,
  drawTitleScreen,
  drawTransitionScreen,
  drawHudPills,
  drawReadoutPanel,
  drawLevel1Prompts,
  drawDebugOverlay,
  drawOutcomeScreen,
  RESTART_BUTTON_GEOMETRY,
  MUTE_BUTTON_GEOMETRY,
  FX_BUTTON_GEOMETRY,
  DBG_BUTTON_GEOMETRY,
  TITLE_LEVEL1_BTN,
  TITLE_LEVEL2_BTN,
  END_LEVEL1_BTN,
  END_LEVEL2_BTN,
} from './hud.js';

export {
  RESTART_BUTTON_GEOMETRY,
  MUTE_BUTTON_GEOMETRY,
  FX_BUTTON_GEOMETRY,
  DBG_BUTTON_GEOMETRY,
  TITLE_LEVEL1_BTN,
  TITLE_LEVEL2_BTN,
  END_LEVEL1_BTN,
  END_LEVEL2_BTN,
};

export const KNOB_GEOMETRY = Object.freeze({
  x: 685,
  y: 318,
  radius: 78,
  minAngle: -Math.PI * 0.75,
  maxAngle: Math.PI * 0.75,
});

/**
 * Orchestrates frame rendering across bench scene, active screen, particles, and debug overlay.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state
 */
export function renderGame(ctx, state) {
  ctx.save();
  if (state.juiceEnabled && state.shakeTime > 0) {
    const mag = Math.min(6, state.shakeTime * 26);
    const ox = (Math.random() * 2 - 1) * mag;
    const oy = (Math.random() * 2 - 1) * mag;
    ctx.translate(ox, oy);
  }

  drawWorkshopBenchScene(ctx, state);

  switch (state.screen) {
    case GAME_STATES.TITLE:
      drawTitleScreen(ctx, state);
      break;
    case GAME_STATES.LEVEL1:
    case GAME_STATES.LEVEL2:
      drawPlayScreen(ctx, state);
      break;
    case GAME_STATES.TRANSITION:
      drawTransitionScreen(ctx, state);
      break;
    case GAME_STATES.WIN:
      drawOutcomeScreen(ctx, state, true);
      break;
    case GAME_STATES.LOSE:
      drawOutcomeScreen(ctx, state, false);
      break;
    default:
      break;
  }

  drawParticles(ctx, state);

  if (state.debugEnabled) {
    drawDebugOverlay(ctx, state);
  }

  ctx.restore();
}

function drawPlayScreen(ctx, state) {
  drawHudPills(ctx, state);

  // Compact potentiometer mount beside the soundboard (keeps bench visuals clear)
  drawPanel(ctx, KNOB_GEOMETRY.x - 118, KNOB_GEOMETRY.y - 118, 236, 260);
  drawPotentiometerKnob(ctx, state);

  // Right upper panel: Routed Workshop Track & Racing Rig
  drawPanel(ctx, 824, 136, 416, 304);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT_UI}`;
  ctx.fillText('WORKSHOP TEST TRACK', 844, 162);
  drawWorkshopTrackAndRig(ctx, state, TRACK_GEOMETRY);

  // Right lower panel: Twin-Motor Voltage Split Bars & Track Telemetry
  drawPanel(ctx, 824, 454, 416, 222);
  drawReadoutPanel(ctx, state);

  if (state.level === 1) {
    drawLevel1Prompts(ctx, state);
  }
}

function drawPotentiometerKnob(ctx, state) {
  const { x, y, radius, minAngle, maxAngle } = KNOB_GEOMETRY;
  const angle = minAngle + state.potValue * (maxAngle - minAngle);

  // Scale ticks around the pot (-PI/2 shifts 0 rad to top dead center)
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = minAngle + t * (maxAngle - minAngle) - Math.PI / 2;
    const inner = radius + 12;
    const outer = radius + (i % 5 === 0 ? 24 : 18);
    ctx.strokeStyle = i % 5 === 0 ? PALETTE.brass : PALETTE.muted;
    ctx.lineWidth = i % 5 === 0 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
    ctx.stroke();
  }

  // Target marker arc
  const targetA = minAngle + state.targetValue * (maxAngle - minAngle) - Math.PI / 2;
  const tolSpan = state.tolerance * (maxAngle - minAngle);
  ctx.strokeStyle = PALETTE.green;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, radius + 8, targetA - tolSpan, targetA + tolSpan);
  ctx.stroke();

  // Knob body
  const knobGrad = ctx.createRadialGradient(x - 16, y - 16, 8, x, y, radius);
  knobGrad.addColorStop(0, '#46372c');
  knobGrad.addColorStop(0.7, '#241b15');
  knobGrad.addColorStop(1, '#120d0a');
  ctx.fillStyle = knobGrad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Indicator line
  const indAngle = angle - Math.PI / 2;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(indAngle) * 20, y + Math.sin(indAngle) * 20);
  ctx.lineTo(x + Math.cos(indAngle) * (radius - 10), y + Math.sin(indAngle) * (radius - 10));
  ctx.stroke();
  ctx.lineCap = 'butt';

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT_UI}`;
  ctx.fillText('Drag or A / D to tune', x, y + radius + 44);
}
