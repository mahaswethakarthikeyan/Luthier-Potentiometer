import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './state.js';
import { getMotorVoltages } from './benchScene.js';

export const PALETTE = Object.freeze({
  bgTop: '#131824',
  bgBottom: '#0b0d13',
  woodLine: 'rgba(212, 168, 83, 0.05)',
  panelBg: 'rgba(11, 13, 19, 0.94)',
  panelBorder: '#5c6b80',
  secondaryBorder: '#5c6b80',
  brass: '#ffd26a',
  brassDark: '#9e7834',
  cream: '#ffffff',
  muted: '#d8cfc0',
  green: '#7ef0a0',
  red: '#ff7b72',
  amber: '#ffbe5c',
});

export const UI_RADIUS = 10;

export const FONT_UI = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_NUM = 'ui-monospace, "Cascadia Mono", "Consolas", monospace';

export const RESTART_BUTTON_GEOMETRY = Object.freeze({
  x: LOGICAL_WIDTH / 2 - 145,
  y: LOGICAL_HEIGHT / 2 + 78,
  w: 290,
  h: 52,
});

export const DBG_BUTTON_GEOMETRY = Object.freeze({
  x: 924,
  y: 28,
  w: 86,
  h: 46,
});

export const FX_BUTTON_GEOMETRY = Object.freeze({
  x: 1020,
  y: 28,
  w: 94,
  h: 46,
});

export const MUTE_BUTTON_GEOMETRY = Object.freeze({
  x: 1124,
  y: 28,
  w: 116,
  h: 46,
});

export const TITLE_LEVEL1_BTN = Object.freeze({
  x: LOGICAL_WIDTH / 2 - 320,
  y: LOGICAL_HEIGHT / 2 + 44,
  w: 300,
  h: 108,
});

export const TITLE_LEVEL2_BTN = Object.freeze({
  x: LOGICAL_WIDTH / 2 + 20,
  y: LOGICAL_HEIGHT / 2 + 44,
  w: 300,
  h: 108,
});

export const END_LEVEL1_BTN = Object.freeze({
  x: LOGICAL_WIDTH / 2 - 190,
  y: LOGICAL_HEIGHT / 2 + 142,
  w: 178,
  h: 36,
});

export const END_LEVEL2_BTN = Object.freeze({
  x: LOGICAL_WIDTH / 2 + 12,
  y: LOGICAL_HEIGHT / 2 + 142,
  w: 178,
  h: 36,
});

export function drawPanel(ctx, x, y, w, h, borderColor = PALETTE.panelBorder, bgColor = PALETTE.panelBg) {
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, UI_RADIUS);
  ctx.fill();
  ctx.stroke();
}

const buttonAnimMap = new Map();

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpHex(hexA, hexB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, clamped));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, clamped));
  const bl = Math.round(lerp(a & 255, b & 255, clamped));
  return `rgb(${r}, ${g}, ${bl})`;
}

function getButtonTransition(id, state, rect) {
  const p = state.uiPointer;
  const hovered = Boolean(
    p && p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h
  );
  const active = Boolean(hovered && p.down);

  const now = state.elapsed || 0;
  let entry = buttonAnimMap.get(id);
  if (!entry) {
    entry = { hoverT: hovered ? 1 : 0, activeT: active ? 1 : 0, lastTime: now };
    buttonAnimMap.set(id, entry);
  }

  const dt = Math.max(0, Math.min(0.1, now - entry.lastTime));
  entry.lastTime = now;
  const rate = 1 - Math.exp(-16 * (dt || 0.016));
  entry.hoverT = lerp(entry.hoverT, hovered ? 1 : 0, rate);
  entry.activeT = lerp(entry.activeT, active ? 1 : 0, 1 - Math.exp(-24 * (dt || 0.016)));
  return entry;
}

export function drawMeterBar(ctx, x, y, w, h, ratio, fillColor) {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = '#161b26';
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();

  if (clamped > 0) {
    const fillW = Math.max(4, (w - 4) * clamped);
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, fillW, h - 4, 4);
    ctx.fill();

    // Subtle top sheen so filled status bars match the high-contrast UI
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, fillW, Math.max(2, (h - 4) * 0.35), 3);
    ctx.fill();
  }
}

export function drawTitleScreen(ctx, state) {
  const cx = LOGICAL_WIDTH / 2;
  const cy = LOGICAL_HEIGHT / 2;

  ctx.fillStyle = 'rgba(11, 13, 19, 0.62)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  drawPanel(ctx, cx - 380, cy - 220, 760, 440);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `600 16px ${FONT_UI}`;
  ctx.fillText('G0554 // ACOUSTIC WORKSHOP BENCH', cx, cy - 160);

  ctx.save();
  ctx.font = `700 44px ${FONT_UI}`;
  ctx.shadowColor = 'rgba(255, 210, 106, 0.42)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Luthier Potentiometer', cx, cy - 102);
  ctx.restore();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 18px ${FONT_UI}`;
  ctx.fillText('Slide the fret rail wiper to split twin-motor voltage & clear calibration gates.', cx, cy - 52);

  const r1 = state.records?.level1 || { bestScore: 0, bestTimeLeft: 0 };
  const r2 = state.records?.level2 || { bestScore: 0, bestTimeLeft: 0 };

  drawLevelCard(ctx, 'title-l1', TITLE_LEVEL1_BTN, state, {
    badge: 'LEVEL 1  (PRESS 1)',
    title: 'Guided Workshop',
    subtitle: '250kΩ • Gentle Turns',
    record: `Best: ${r1.bestScore} pts  •  ${r1.bestTimeLeft.toFixed(1)}s`,
    accent: PALETTE.green,
  });

  drawLevelCard(ctx, 'title-l2', TITLE_LEVEL2_BTN, state, {
    badge: 'LEVEL 2  (PRESS 2)',
    title: 'Tension Gauntlet',
    subtitle: '500kΩ • Multi-Node & Sweeps',
    record: `Best: ${r2.bestScore} pts  •  ${r2.bestTimeLeft.toFixed(1)}s`,
    accent: PALETTE.brass,
  });

  const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 3.2);
  ctx.fillStyle = `rgba(226, 182, 94, ${pulse.toFixed(3)})`;
  ctx.font = `600 15.5px ${FONT_UI}`;
  ctx.fillText('Click a Stage Card or Press 1 / 2 / Space to Begin', cx, cy + 178);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 12.5px ${FONT_UI}`;
  ctx.fillText('Controls: Drag Rail / Knob  •  A/D or ←/→ (Shift: Fine)  •  M: Mute  •  F1: Debug', cx, cy + 202);
}

function drawLevelCard(ctx, id, rect, state, { badge, title, subtitle, record, accent }) {
  const { hoverT, activeT } = getButtonTransition(id, state, rect);
  const yOffset = lerp(lerp(0, -2.5, hoverT), 2, activeT);
  const scale = lerp(lerp(1, 1.02, hoverT), 0.985, activeT);
  const idleFloat = Math.sin((state.elapsed || 0) * 2.2 + (id === 'title-l2' ? 1.4 : 0)) * 1.2 * (1 - hoverT);
  const baseFill = lerpHex('#131824', '#1d2536', hoverT);
  const fill = lerpHex(baseFill, '#0d1018', activeT);
  const stroke = lerpHex(accent, '#fff1d6', hoverT * 0.85);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;

  ctx.save();
  ctx.translate(cx, cy + yOffset + idleFloat);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  if (hoverT > 0.02) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14 * hoverT;
  }

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lerp(2, 2.6, hoverT);
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, UI_RADIUS);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillText(badge, cx, rect.y + 24);

  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 20px ${FONT_UI}`;
  ctx.fillText(title, cx, rect.y + 50);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 13px ${FONT_UI}`;
  ctx.fillText(subtitle, cx, rect.y + 72);

  ctx.fillStyle = PALETTE.brass;
  ctx.font = `600 12.5px ${FONT_NUM}`;
  ctx.fillText(record, cx, rect.y + 94);
  ctx.restore();
}

export function drawTransitionScreen(ctx, state) {
  const cx = LOGICAL_WIDTH / 2;
  const cy = LOGICAL_HEIGHT / 2;
  const duration = state.transition?.duration || 1.45;
  const progress = Math.max(0, Math.min(1, state.screenTime / duration));

  ctx.fillStyle = 'rgba(11, 13, 19, 0.74)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (state.juiceEnabled && state.screenTime < 0.75) {
    const t = state.screenTime / 0.75;
    ctx.save();
    ctx.strokeStyle = `rgba(126, 240, 160, ${((1 - t) * 0.65).toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 120 + t * 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawPanel(ctx, cx - 320, cy - 130, 640, 260);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.green;
  ctx.font = `700 34px ${FONT_UI}`;
  ctx.fillText('STAGE 1 COMPLETE', cx, cy - 54);

  ctx.fillStyle = PALETTE.cream;
  ctx.font = `500 18px ${FONT_UI}`;
  ctx.fillText('Switching bench bus to 18V — Stage 2: Multi-Node Gauntlet', cx, cy - 10);

  drawMeterBar(ctx, cx - 200, cy + 24, 400, 18, progress, PALETTE.brass);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT_NUM}`;
  ctx.fillText(`Current Score: ${state.score}`, cx, cy + 78);
}

export function drawHudPills(ctx, state) {
  drawStagePill(ctx, state);
  drawTimerComboPill(ctx, state);
  drawDebugButton(ctx, state);
  drawFxButton(ctx, state);
  drawMuteButton(ctx, state);
}

function drawStagePill(ctx, state) {
  drawPanel(ctx, 40, 28, 356, 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 14.5px ${FONT_UI}`;
  ctx.fillText(`STAGE ${state.level}/2  •  ${state.level === 1 ? '250kΩ' : '500kΩ'}`, 56, 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe066';
  ctx.font = `700 16px ${FONT_NUM}`;
  ctx.fillText(`SCORE ${state.score}`, 380, 56);
}

function drawTimerComboPill(ctx, state) {
  drawPanel(ctx, 418, 28, 382, 46);
  const lowTime = state.timeLeft < 8.0;
  const flash = state.juiceEnabled ? state.timerFlash || 0 : 0;

  if (flash > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(114, 223, 147, ${flash.toFixed(2)})`;
    ctx.fillStyle = `rgba(114, 223, 147, ${(flash * 0.22).toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(418, 28, 382, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = flash > 0.2 ? PALETTE.green : lowTime ? PALETTE.red : PALETTE.cream;
  ctx.font = `700 17px ${FONT_NUM}`;
  ctx.fillText(`TIME ${state.timeLeft.toFixed(1)}s`, 436, 57);

  ctx.textAlign = 'right';
  ctx.fillStyle = state.combo > 0 ? PALETTE.green : PALETTE.muted;
  ctx.font = `700 15.5px ${FONT_NUM}`;
  ctx.fillText(`COMBO ${state.combo} (x${state.multiplier.toFixed(1)})`, 782, 57);
}

function drawHudTogglePill(ctx, id, rect, state, { label, baseTextColor, baseBorder = PALETTE.secondaryBorder, hoverBorder = '#8b99ab', activeTextColor }) {
  const { hoverT, activeT } = getButtonTransition(id, state, rect);
  const yOff = lerp(0, 1.5, activeT);
  const border = lerpHex(baseBorder, hoverBorder, hoverT);
  const bg = lerpHex(lerpHex('#12161f', '#1d2432', hoverT), '#0d1017', activeT);
  const textColor = lerpHex(baseTextColor, activeTextColor, hoverT);

  drawPanel(ctx, rect.x, rect.y + yOff, rect.w, rect.h, border, bg);
  ctx.textAlign = 'center';
  ctx.fillStyle = textColor;
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 28 + yOff);
}

function drawDebugButton(ctx, state) {
  drawHudTogglePill(ctx, 'hud-dbg', DBG_BUTTON_GEOMETRY, state, {
    label: 'DBG (F1)',
    baseTextColor: state.debugEnabled ? PALETTE.amber : '#9aa6b8',
    baseBorder: PALETTE.secondaryBorder,
    hoverBorder: state.debugEnabled ? PALETTE.amber : '#8b99ab',
    activeTextColor: state.debugEnabled ? PALETTE.amber : '#dce4ef',
  });
}

function drawFxButton(ctx, state) {
  drawHudTogglePill(ctx, 'hud-fx', FX_BUTTON_GEOMETRY, state, {
    label: state.juiceEnabled ? 'FX ON (J)' : 'FX OFF (J)',
    baseTextColor: state.juiceEnabled ? '#8fd4a4' : '#9aa6b8',
    baseBorder: PALETTE.secondaryBorder,
    hoverBorder: state.juiceEnabled ? '#7ef0a0' : '#8b99ab',
    activeTextColor: state.juiceEnabled ? PALETTE.green : '#dce4ef',
  });
}

function drawMuteButton(ctx, state) {
  drawHudTogglePill(ctx, 'hud-mute', MUTE_BUTTON_GEOMETRY, state, {
    label: state.muted ? 'MUTED (M)' : 'AUDIO (M)',
    baseTextColor: state.muted ? '#8b95a5' : '#b8c2d1',
    baseBorder: PALETTE.secondaryBorder,
    hoverBorder: '#8b99ab',
    activeTextColor: '#e2e8f0',
  });
}

export function drawReadoutPanel(ctx, state) {
  const px = 846;
  const pw = 372;
  const halfW = (pw - 14) / 2;
  const { voltageA, voltageB } = getMotorVoltages(state);
  const ratioA = state.voltageTotal > 0 ? voltageA / state.voltageTotal : 0.5;
  const ratioB = state.voltageTotal > 0 ? voltageB / state.voltageTotal : 0.5;
  const bipolar = (state.potValue * 2 - 1).toFixed(2);
  const inRange = state.rig.inTolerance;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef2f7';
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText('TWIN-MOTOR VOLTAGE SPLIT', px, 476);

  ctx.textAlign = 'right';
  ctx.fillStyle = inRange ? PALETTE.green : PALETTE.amber;
  ctx.font = `700 13px ${FONT_NUM}`;
  ctx.fillText(`WIPER ${state.potValue.toFixed(2)} (${Number(bipolar) >= 0 ? '+' : ''}${bipolar})`, px + pw, 476);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 12.5px ${FONT_NUM}`;
  ctx.fillText(`L-MOTOR ${voltageA.toFixed(1)}V`, px, 498);
  ctx.fillText(`R-MOTOR ${voltageB.toFixed(1)}V`, px + halfW + 14, 498);

  drawMeterBar(ctx, px, 505, halfW, 16, ratioA, '#ff9c66');
  drawMeterBar(ctx, px + halfW + 14, 505, halfW, 16, ratioB, PALETTE.brass);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef2f7';
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText(`TRACK PROGRESS (${Math.round(state.rig.trackProgress * 100)}%)`, px, 545);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `700 12px ${FONT_NUM}`;
  ctx.fillText(`${Math.round(state.rig.speed)} px/s`, px + pw, 545);
  drawMeterBar(ctx, px, 552, pw, 16, state.rig.trackProgress, inRange ? PALETTE.green : PALETTE.amber);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef2f7';
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText(`CIRCUIT STABILITY (${Math.round(state.stability * 100)}%)`, px, 592);
  const stabColor = state.stability > 0.7 ? PALETTE.green : state.stability > 0.4 ? PALETTE.brass : PALETTE.red;
  drawMeterBar(ctx, px, 599, pw, 16, state.stability, stabColor);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 11.5px ${FONT_UI}`;
  ctx.fillText('Drag rail/knob  •  A/D or ←/→ (Shift: Fine)  •  1/2/3: Snap  •  R: Restart', px, 646);
}

export function drawLevel1Prompts(ctx, state) {
  let prompt = '';
  if (state.gatesPassed < 2) {
    prompt = 'GUIDE: Slide the copper rail (or A/D) into the green band to balance Left & Right motors';
  } else if (state.gatesPassed < 4) {
    prompt = 'GUIDE: Clear brass gates inside the green band to build Combos & +2.0s timer bonus';
  } else {
    prompt = 'GUIDE: Route around the vibrating red string to keep your combo streak intact';
  }

  ctx.save();
  drawPanel(ctx, 142, 654, 556, 30, PALETTE.panelBorder, PALETTE.panelBg);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `500 12.5px ${FONT_UI}`;
  ctx.fillText(prompt, 420, 673);
  ctx.restore();
}

export function drawDebugOverlay(ctx, state) {
  const { voltageA, voltageB } = getMotorVoltages(state);
  const splitA = state.voltageTotal > 0 ? Math.round((voltageA / state.voltageTotal) * 100) : 50;
  const splitB = 100 - splitA;
  const bipolar = (state.potValue * 2 - 1).toFixed(3);
  const err = Math.abs(state.potValue - state.targetValue).toFixed(3);

  const bx = 40;
  const by = 84;
  ctx.save();
  drawPanel(ctx, bx, by, 356, 112, PALETTE.panelBorder, PALETTE.panelBg);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 12px ${FONT_NUM}`;
  ctx.fillText(`DEBUG TELEMETRY  •  FPS: ${Math.round(state.fps)}`, bx + 12, by + 22);

  ctx.fillStyle = PALETTE.cream;
  ctx.font = `500 12px ${FONT_NUM}`;
  ctx.fillText(`WIPER : ${state.potValue.toFixed(3)} (${Number(bipolar) >= 0 ? '+' : ''}${bipolar})`, bx + 12, by + 44);
  ctx.fillText(`TARGET: ${state.targetValue.toFixed(3)}  ERR: ${err} (TOL ${state.tolerance.toFixed(3)})`, bx + 12, by + 63);
  ctx.fillText(`MOTORS: L ${voltageA.toFixed(2)}V (${splitA}%) | R ${voltageB.toFixed(2)}V (${splitB}%)`, bx + 12, by + 82);
  ctx.fillText(`STATE : ${state.screen} | SPD ${Math.round(state.rig.speed)} | PROG ${Math.round(state.rig.trackProgress * 100)}%`, bx + 12, by + 101);
  ctx.restore();
}

export function drawOutcomeScreen(ctx, state, isWin) {
  const cx = LOGICAL_WIDTH / 2;
  const cy = LOGICAL_HEIGHT / 2;

  ctx.fillStyle = isWin ? 'rgba(8, 13, 11, 0.76)' : 'rgba(16, 8, 9, 0.80)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (isWin && state.juiceEnabled && state.screenTime < 0.85) {
    const t = state.screenTime / 0.85;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 210, 106, ${((1 - t) * 0.65).toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 140 + t * 290, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const cardX = cx - 360;
  const cardY = cy - 210;
  const cardW = 720;
  const cardH = 420;
  const cardBg = isWin ? 'rgba(13, 22, 18, 0.96)' : 'rgba(26, 14, 16, 0.96)';
  const cardBorder = isWin ? '#58c47e' : '#d45d55';

  ctx.save();
  ctx.shadowColor = isWin ? 'rgba(0, 0, 0, 0.6)' : 'rgba(12, 2, 4, 0.72)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;
  drawPanel(ctx, cardX, cardY, cardW, cardH, cardBorder, cardBg);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = isWin ? PALETTE.green : PALETTE.red;
  ctx.font = `700 44px ${FONT_UI}`;
  ctx.fillText(isWin ? 'CALIBRATION COMPLETE' : 'RUN FAILED', cx, cy - 126);

  ctx.fillStyle = PALETTE.cream;
  ctx.font = `500 20px ${FONT_UI}`;
  ctx.fillText(
    state.outcomeReason || (isWin ? 'All workshop stages completed.' : 'Workshop calibration failed.'),
    cx,
    cy - 78
  );

  const stats = [
    ['FINAL SCORE', `${state.score}`],
    ['BEST COMBO', `${state.maxCombo}x`],
    ['GATES CLEARED', `${state.gatesPassed}`],
    ['TIME LEFT', `${state.timeLeft.toFixed(1)}s`],
  ];

  const colW = 160;
  const startX = cx - colW * 1.5;
  stats.forEach(([label, val], idx) => {
    const sx = startX + idx * colW;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT_UI}`;
    ctx.fillText(label, sx, cy - 16);

    ctx.fillStyle = PALETTE.brass;
    ctx.font = `700 26px ${FONT_NUM}`;
    ctx.fillText(val, sx, cy + 18);
  });

  const btn = RESTART_BUTTON_GEOMETRY;
  const restartUi = getButtonTransition('end-restart', state, btn);
  const btnY = btn.y + lerp(lerp(0, -1.5, restartUi.hoverT), 2, restartUi.activeT);
  const btnScale = lerp(lerp(1, 1.025, restartUi.hoverT), 0.98, restartUi.activeT);
  const btnCx = btn.x + btn.w / 2;
  const btnCy = btnY + btn.h / 2;
  const topColor = lerpHex(lerpHex('#e2b65e', '#f5d284', restartUi.hoverT), '#c89c46', restartUi.activeT);
  const botColor = lerpHex(lerpHex('#9b732b', '#b58835', restartUi.hoverT), '#7e5c1f', restartUi.activeT);

  ctx.save();
  ctx.translate(btnCx, btnCy);
  ctx.scale(btnScale, btnScale);
  ctx.translate(-btnCx, -btnCy);

  const btnGrad = ctx.createLinearGradient(btn.x, btnY, btn.x, btnY + btn.h);
  btnGrad.addColorStop(0, topColor);
  btnGrad.addColorStop(1, botColor);
  ctx.fillStyle = btnGrad;
  ctx.strokeStyle = lerpHex('#f2d08a', '#fff5dc', restartUi.hoverT);
  ctx.lineWidth = lerp(2, 2.6, restartUi.hoverT);
  ctx.beginPath();
  ctx.roundRect(btn.x, btnY, btn.w, btn.h, UI_RADIUS);
  ctx.fill();
  ctx.stroke();

  // Subtle idle diagonal sheen sweep across primary menu button
  const sheenPhase = ((state.elapsed || 0) * 0.55) % 2.4;
  if (sheenPhase < 1.0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(btn.x + 2, btnY + 2, btn.w - 4, btn.h - 4, UI_RADIUS - 2);
    ctx.clip();
    const sx = btn.x - 60 + sheenPhase * (btn.w + 120);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(sx, btnY);
    ctx.lineTo(sx + 28, btnY);
    ctx.lineTo(sx + 8, btnY + btn.h);
    ctx.lineTo(sx - 20, btnY + btn.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = '#140e0a';
  ctx.font = `700 20px ${FONT_UI}`;
  ctx.fillText(isWin ? 'PLAY AGAIN  (R)' : 'INSTANT RESTART  (R)', cx, btnY + 33);
  ctx.restore();

  [
    ['end-l1', END_LEVEL1_BTN, 'STAGE 1  (1)'],
    ['end-l2', END_LEVEL2_BTN, 'STAGE 2  (2)'],
  ].forEach(([id, b, label]) => {
    const ui = getButtonTransition(id, state, b);
    const by = b.y + lerp(lerp(0, -1, ui.hoverT), 1.5, ui.activeT);
    const s = lerp(lerp(1, 1.02, ui.hoverT), 0.985, ui.activeT);
    const bxCenter = b.x + b.w / 2;
    const byCenter = by + b.h / 2;

    ctx.save();
    ctx.translate(bxCenter, byCenter);
    ctx.scale(s, s);
    ctx.translate(-bxCenter, -byCenter);

    ctx.fillStyle = lerpHex(lerpHex('#151922', '#212836', ui.hoverT), '#0f1219', ui.activeT);
    ctx.strokeStyle = lerpHex(PALETTE.secondaryBorder, '#8b9bb0', ui.hoverT);
    ctx.lineWidth = lerp(1.5, 2.0, ui.hoverT);
    ctx.beginPath();
    ctx.roundRect(b.x, by, b.w, b.h, UI_RADIUS);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = lerpHex('#a8b3c4', '#e2e8f0', ui.hoverT);
    ctx.font = `600 13px ${FONT_UI}`;
    ctx.fillText(label, b.x + b.w / 2, by + 23);
    ctx.restore();
  });

  const activeKey = state.level === 2 ? 'level2' : 'level1';
  const rec = state.records?.[activeKey] || { bestScore: 0, bestTimeLeft: 0 };
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 13px ${FONT_UI}`;
  ctx.fillText(
    `Stage ${state.level} Best: ${rec.bestScore} pts (${rec.bestTimeLeft.toFixed(1)}s left)  •  Esc: Title`,
    cx,
    cy + 198
  );
}
