import { LOGICAL_WIDTH, LOGICAL_HEIGHT, LEVEL2_FRET_NODES } from './state.js';
import { getHazardSegment } from './physics.js';

export const WIPER_RAIL_GEOMETRY = Object.freeze({
  left: 170,
  right: 670,
  y1: 594,
  y2: 626,
});

/**
 * Computes the current DC voltage split between Drive Motor A and Drive Motor B.
 * @param {{ potValue: number, voltageTotal: number }} state
 * @returns {{ voltageA: number, voltageB: number }}
 */
export function getMotorVoltages(state) {
  const ratioB = Math.max(0, Math.min(1, state.potValue));
  const ratioA = 1 - ratioB;
  return {
    voltageA: state.voltageTotal * ratioA,
    voltageB: state.voltageTotal * ratioB,
  };
}

/**
 * Draws the rich top-down/angled acoustic luthier workshop bench scene:
 * mahogany workbench planks, spruce soundboard with X-bracing, brass frets,
 * copper wiper rails, and twin electric/mechanical drive motors.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state
 */
export function drawWorkshopBenchScene(ctx, state) {
  drawMahoganyBench(ctx);
  drawSpruceSoundboardAndBracing(ctx);
  drawFretboardWithBrassFrets(ctx, state);
  drawCopperWiperRails(ctx, state);
  drawTwinDriveMotors(ctx, state);
}

function drawMahoganyBench(ctx) {
  // Base warm mahogany gradient
  const baseGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  baseGrad.addColorStop(0, '#3a1f14');
  baseGrad.addColorStop(0.5, '#2b160e');
  baseGrad.addColorStop(1, '#1e0f09');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Angled/perspective workbench plank seams & mahogany grain
  const plankHeights = [140, 155, 165, 150, 110];
  let yCursor = 0;

  plankHeights.forEach((h, idx) => {
    const shade = idx % 2 === 0 ? 'rgba(92, 46, 26, 0.24)' : 'rgba(28, 13, 8, 0.22)';
    ctx.fillStyle = shade;
    ctx.fillRect(0, yCursor, LOGICAL_WIDTH, h);

    // Fine mahogany wood grain fibers
    ctx.strokeStyle = 'rgba(18, 8, 4, 0.34)';
    ctx.lineWidth = 1;
    for (let g = 8; g < h; g += 11) {
      ctx.beginPath();
      const gy = yCursor + g;
      ctx.moveTo(0, gy);
      for (let x = 160; x <= LOGICAL_WIDTH; x += 160) {
        const wave = Math.sin(x * 0.006 + idx * 1.7 + g * 0.13) * 3.5;
        ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();
    }

    // Subtle cathedral grain figure
    ctx.strokeStyle = 'rgba(165, 96, 56, 0.09)';
    ctx.lineWidth = 1.5;
    const cx = 220 + ((idx * 270) % 780);
    const cy = yCursor + h * 0.5;
    for (let r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 48, r * 11, -0.04, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Plank joint groove
    yCursor += h;
    ctx.fillStyle = 'rgba(10, 4, 2, 0.65)';
    ctx.fillRect(0, yCursor - 2, LOGICAL_WIDTH, 2);
    ctx.fillStyle = 'rgba(212, 168, 83, 0.06)';
    ctx.fillRect(0, yCursor, LOGICAL_WIDTH, 1);
  });

  // Subtle angled workbench vise / brass corner brackets
  drawBenchCornerClamp(ctx, 26, 26, 1, 1);
  drawBenchCornerClamp(ctx, LOGICAL_WIDTH - 26, 26, -1, 1);
  drawBenchCornerClamp(ctx, 26, LOGICAL_HEIGHT - 26, 1, -1);
  drawBenchCornerClamp(ctx, LOGICAL_WIDTH - 26, LOGICAL_HEIGHT - 26, -1, -1);
}

function drawBenchCornerClamp(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.fillStyle = '#8b692b';
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(42, 0);
  ctx.lineTo(42, 10);
  ctx.lineTo(10, 10);
  ctx.lineTo(10, 42);
  ctx.lineTo(0, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass screw heads
  ctx.fillStyle = '#f2d08a';
  [
    [28, 5],
    [5, 28],
    [5, 5],
  ].forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawSpruceSoundboardAndBracing(ctx) {
  ctx.save();
  // Slight top-down angled perspective placement on the left-center bench
  ctx.translate(390, 395);
  ctx.rotate(-0.045);

  // Drop shadow of soundboard blank on mahogany bench
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  traceAcousticBodyPath(ctx, 8, 12);
  ctx.fill();

  // Sitka Spruce soundboard fill
  const spruceGrad = ctx.createLinearGradient(-260, -200, 260, 200);
  spruceGrad.addColorStop(0, '#e8cf9d');
  spruceGrad.addColorStop(0.5, '#dfc088');
  spruceGrad.addColorStop(1, '#c9a468');
  ctx.fillStyle = spruceGrad;
  ctx.strokeStyle = '#6c4828';
  ctx.lineWidth = 3;
  ctx.beginPath();
  traceAcousticBodyPath(ctx, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Clip inside soundboard for fine spruce grain & bracing
  ctx.save();
  ctx.beginPath();
  traceAcousticBodyPath(ctx, 0, 0);
  ctx.clip();

  // Fine straight Sitka spruce vertical grain lines
  ctx.strokeStyle = 'rgba(135, 92, 42, 0.17)';
  ctx.lineWidth = 1;
  for (let gx = -290; gx <= 290; gx += 5.5) {
    ctx.beginPath();
    ctx.moveTo(gx, -230);
    ctx.lineTo(gx + Math.sin(gx * 0.05) * 1.5, 230);
    ctx.stroke();
  }

  // Bookmatched center seam
  ctx.strokeStyle = 'rgba(92, 56, 24, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -230);
  ctx.lineTo(0, 230);
  ctx.stroke();

  // Soundhole & inlaid rosette
  const shY = -58;
  ctx.strokeStyle = '#6f4222';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, shY, 64, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, shY, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, shY, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Dark interior cavity
  ctx.fillStyle = '#19100a';
  ctx.beginPath();
  ctx.arc(0, shY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Soundboard Bracing (X-bracing + upper transverse + lower tone bars)
  drawBraceStrip(ctx, -125, -155, 125, -155, 12); // Upper transverse brace
  drawBraceStrip(ctx, -140, -10, 130, 165, 11);   // X-brace arm 1
  drawBraceStrip(ctx, 140, -10, -130, 165, 11);   // X-brace arm 2
  drawBraceStrip(ctx, -110, 115, -35, 185, 8);    // Lower tone bar L
  drawBraceStrip(ctx, 35, 185, 110, 115, 8);      // Lower tone bar R
  drawBraceStrip(ctx, -155, 25, -90, 72, 7);      // Finger brace L
  drawBraceStrip(ctx, 155, 25, 90, 72, 7);        // Finger brace R

  // Center X-joint linen/maple patch
  ctx.fillStyle = '#b98f56';
  ctx.strokeStyle = '#6f4b25';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-16, 62, 32, 32, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function traceAcousticBodyPath(ctx, ox, oy) {
  ctx.moveTo(ox, oy - 195);
  ctx.bezierCurveTo(ox + 125, oy - 195, ox + 175, oy - 125, ox + 145, oy - 48);
  ctx.bezierCurveTo(ox + 122, oy - 5, ox + 135, oy + 20, ox + 185, oy + 78);
  ctx.bezierCurveTo(ox + 225, oy + 145, ox + 165, oy + 220, ox, oy + 220);
  ctx.bezierCurveTo(ox - 165, oy + 220, ox - 225, oy + 145, ox - 185, oy + 78);
  ctx.bezierCurveTo(ox - 135, oy + 20, ox - 122, oy - 5, ox - 145, oy - 48);
  ctx.bezierCurveTo(ox - 175, oy - 125, ox - 125, oy - 195, ox, oy - 195);
  ctx.closePath();
}

function drawBraceStrip(ctx, x1, y1, x2, y2, width) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);

  // Soft shadow on spruce top
  ctx.fillStyle = 'rgba(42, 22, 8, 0.28)';
  ctx.fillRect(2, -width / 2 + 3, len - 4, width);

  // Scalloped spruce brace body
  const braceGrad = ctx.createLinearGradient(0, -width / 2, 0, width / 2);
  braceGrad.addColorStop(0, '#f4dfb6');
  braceGrad.addColorStop(0.55, '#d5b178');
  braceGrad.addColorStop(1, '#9d7440');
  ctx.fillStyle = braceGrad;
  ctx.strokeStyle = '#6f4c24';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(0, -width / 2, len, width, 3);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawFretboardWithBrassFrets(ctx, state) {
  ctx.save();
  ctx.translate(390, 200);
  ctx.rotate(-0.045);

  const topWidth = 66;
  const bottomWidth = 86;
  const length = 215;

  // Fretboard shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(-topWidth / 2 + 5, -length / 2 + 6);
  ctx.lineTo(topWidth / 2 + 5, -length / 2 + 6);
  ctx.lineTo(bottomWidth / 2 + 5, length / 2 + 6);
  ctx.lineTo(-bottomWidth / 2 + 5, length / 2 + 6);
  ctx.closePath();
  ctx.fill();

  // Rosewood/ebony fingerboard body
  const roseGrad = ctx.createLinearGradient(-40, 0, 40, 0);
  roseGrad.addColorStop(0, '#2a1812');
  roseGrad.addColorStop(0.5, '#3b2218');
  roseGrad.addColorStop(1, '#23130e');
  ctx.fillStyle = roseGrad;
  ctx.strokeStyle = '#5c3b28';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-topWidth / 2, -length / 2);
  ctx.lineTo(topWidth / 2, -length / 2);
  ctx.lineTo(bottomWidth / 2, length / 2);
  ctx.lineTo(-bottomWidth / 2, length / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bone nut at top of neck
  ctx.fillStyle = '#efe6d0';
  ctx.fillRect(-topWidth / 2, -length / 2 - 4, topWidth, 7);

  // Brass frets with realistic tapering spacing & metallic crown highlight
  const fretOffsets = [-82, -52, -24, 2, 26, 48, 68, 86];
  fretOffsets.forEach((fy, idx) => {
    const t = (fy + length / 2) / length;
    const w = topWidth + (bottomWidth - topWidth) * t;

    // Fret tang shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(-w / 2 + 1, fy + 2, w - 2, 2.5);

    // Brass fret crown
    const fretGrad = ctx.createLinearGradient(0, fy - 2, 0, fy + 2);
    fretGrad.addColorStop(0, '#f7dc92');
    fretGrad.addColorStop(0.5, '#cfa042');
    fretGrad.addColorStop(1, '#7a581c');
    ctx.fillStyle = fretGrad;
    ctx.fillRect(-w / 2 + 1, fy - 1.5, w - 2, 3.5);

    // Pearloid fret inlays
    if (idx === 2 || idx === 4 || idx === 6) {
      const midY = (fy + fretOffsets[idx - 1]) / 2;
      ctx.fillStyle = 'rgba(240, 232, 214, 0.78)';
      ctx.beginPath();
      ctx.arc(0, midY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Fret target zone & live wiper marker along the fretboard width
  const spanHalf = 42;
  const targetLeft = -spanHalf + (state.targetValue - state.tolerance) * (spanHalf * 2);
  const targetRight = -spanHalf + (state.targetValue + state.tolerance) * (spanHalf * 2);
  const clampedL = Math.max(-spanHalf, targetLeft);
  const clampedR = Math.min(spanHalf, targetRight);

  ctx.fillStyle = 'rgba(107, 212, 138, 0.25)';
  ctx.strokeStyle = 'rgba(107, 212, 138, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(clampedL, -length / 2 + 8, Math.max(6, clampedR - clampedL), length - 16, 4);
  ctx.fill();
  ctx.stroke();

  // Sweet-spot center pip on fretboard
  const sweetX = -spanHalf + Math.max(0, Math.min(1, state.targetValue)) * (spanHalf * 2);
  drawDiamondPip(ctx, sweetX, 0, 5.5, '#6bd48a');

  // Upcoming fret node preview pip on fretboard in Level 2
  if (state.level === 2) {
    const nextNode = LEVEL2_FRET_NODES[(state.gatesPassed + 1) % LEVEL2_FRET_NODES.length];
    const nextFretX = -spanHalf + nextNode * (spanHalf * 2);
    drawDiamondPip(ctx, nextFretX, -36, 4.5, '#e8a84a');
  }

  const markerX = -spanHalf + Math.max(0, Math.min(1, state.potValue)) * (spanHalf * 2);
  ctx.strokeStyle = '#f2d08a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(markerX, -length / 2 + 4);
  ctx.lineTo(markerX, length / 2 - 4);
  ctx.stroke();

  ctx.restore();
}

function drawDiamondPip(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

function drawCopperWiperRails(ctx, state) {
  const { left: railLeft, right: railRight, y1: railY1, y2: railY2 } = WIPER_RAIL_GEOMETRY;
  const railWidth = railRight - railLeft;

  // Insulating phenolic mounting strip underneath copper rails
  ctx.fillStyle = '#1b130e';
  ctx.strokeStyle = '#4c3828';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(railLeft - 24, railY1 - 18, railWidth + 48, 68, 8);
  ctx.fill();
  ctx.stroke();

  // Twin parallel copper wiper rails
  [railY1, railY2].forEach((ry) => {
    const cuGrad = ctx.createLinearGradient(0, ry - 4, 0, ry + 4);
    cuGrad.addColorStop(0, '#f2a97e');
    cuGrad.addColorStop(0.45, '#c96f40');
    cuGrad.addColorStop(1, '#78391b');
    ctx.fillStyle = cuGrad;
    ctx.beginPath();
    ctx.roundRect(railLeft, ry - 4, railWidth, 8, 3);
    ctx.fill();

    // Brass standoff rivets at rail ends
    [railLeft + 4, railRight - 4].forEach((rx) => {
      ctx.fillStyle = '#d4a853';
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Etched scale ticks along the copper rail
  ctx.strokeStyle = 'rgba(242, 232, 213, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const tx = railLeft + (railWidth * i) / 10;
    ctx.beginPath();
    ctx.moveTo(tx, railY1 + 7);
    ctx.lineTo(tx, railY2 - 7);
    ctx.stroke();
  }

  // Target ratio tolerance zone highlight on the copper wiper rail
  const tolLeft = railLeft + railWidth * Math.max(0, state.targetValue - state.tolerance);
  const tolRight = railLeft + railWidth * Math.min(1, state.targetValue + state.tolerance);
  ctx.fillStyle = 'rgba(107, 212, 138, 0.24)';
  ctx.strokeStyle = 'rgba(107, 212, 138, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(tolLeft, railY1 - 7, Math.max(8, tolRight - tolLeft), 46, 4);
  ctx.fill();
  ctx.stroke();

  // Sweet-spot center pip on copper wiper rail
  const sweetRailX = railLeft + railWidth * Math.max(0, Math.min(1, state.targetValue));
  drawDiamondPip(ctx, sweetRailX, (railY1 + railY2) / 2, 6, '#6bd48a');

  // Next fret node preview marker + directional cue in Level 2
  if (state.level === 2) {
    const nextNode = LEVEL2_FRET_NODES[(state.gatesPassed + 1) % LEVEL2_FRET_NODES.length];
    const nextX = railLeft + railWidth * nextNode;
    ctx.strokeStyle = 'rgba(232, 168, 74, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(nextX, railY1 - 10);
    ctx.lineTo(nextX, railY2 + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    drawDiamondPip(ctx, nextX, railY1 - 14, 5, '#e8a84a');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8a84a';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    const arrow = nextNode > state.targetValue ? 'NEXT →' : nextNode < state.targetValue ? '← NEXT' : 'NEXT';
    ctx.fillText(arrow, nextX, railY1 - 22);
  }

  // Sliding brass/carbon wiper carriage tied to state.potValue
  const wiperX = railLeft + railWidth * Math.max(0, Math.min(1, state.potValue));
  const p = state.uiPointer;
  const railHovered =
    p &&
    (p.draggingRail ||
      (p.x >= railLeft - 34 && p.x <= railRight + 34 && p.y >= railY1 - 34 && p.y <= railY2 + 34));
  const startPulse = state.wiperStartAnim || 0;

  ctx.save();
  if (startPulse > 0.01) {
    const scale = 1 + Math.sin(startPulse * Math.PI) * 0.08;
    ctx.translate(wiperX, (railY1 + railY2) / 2);
    ctx.scale(scale, scale);
    ctx.translate(-wiperX, -(railY1 + railY2) / 2);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(wiperX - 15, railY1 - 10, 30, 52);

  const carriageGrad = ctx.createLinearGradient(wiperX - 16, 0, wiperX + 16, 0);
  carriageGrad.addColorStop(0, '#8b692b');
  carriageGrad.addColorStop(0.5, railHovered || startPulse > 0.2 ? '#fff1d6' : '#f0cc7a');
  carriageGrad.addColorStop(1, '#8b692b');
  ctx.fillStyle = carriageGrad;
  ctx.strokeStyle = p?.draggingRail ? '#72df93' : railHovered ? '#ffe0a3' : '#3b2816';
  ctx.lineWidth = railHovered ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.roundRect(wiperX - 16, railY1 - 13, 32, 54, 5);
  ctx.fill();
  ctx.stroke();

  // Contact carbon brushes with gentle idle energized pulse
  const idleGlow = 0.5 + 0.5 * Math.sin((state.elapsed || 0) * 3.1);
  [railY1, railY2].forEach((ry) => {
    ctx.fillStyle = `rgba(255, 224, 163, ${(0.18 + idleGlow * 0.22).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(wiperX, ry, 6.5 + idleGlow * 1.5 + startPulse * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe0a3';
    ctx.beginPath();
    ctx.arc(wiperX, ry, 3.5 + startPulse * 1.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Braided copper lead wires running from rail ends toward the twin motors
  drawCopperLeadWire(ctx, railLeft, railY1, 108, 560, '#d87a4a');
  drawCopperLeadWire(ctx, railRight, railY2, 742, 560, '#d87a4a');
}

function drawCopperLeadWire(ctx, x1, y1, x2, y2, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 26, x2, y2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawTwinDriveMotors(ctx, state) {
  const { voltageA, voltageB } = getMotorVoltages(state);

  // Left Drive Motor (Drive A) & Right Drive Motor (Drive B)
  drawSingleDriveMotor(ctx, {
    x: 108,
    y: 520,
    label: 'DRIVE A',
    voltage: voltageA,
    totalVoltage: state.voltageTotal,
    angle: state.motorAngleA,
  });

  drawSingleDriveMotor(ctx, {
    x: 742,
    y: 520,
    label: 'DRIVE B',
    voltage: voltageB,
    totalVoltage: state.voltageTotal,
    angle: state.motorAngleB,
  });
}

function drawSingleDriveMotor(ctx, { x, y, label, voltage, totalVoltage, angle }) {
  const speedNorm = totalVoltage > 0 ? Math.max(0, Math.min(1, voltage / totalVoltage)) : 0;

  ctx.save();
  ctx.translate(x, y);

  // Mounting bracket shadow & brass plate
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-52, -46, 108, 104, 10);
  ctx.fill();

  ctx.fillStyle = '#2d2219';
  ctx.strokeStyle = '#8b692b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-54, -50, 108, 104, 10);
  ctx.fill();
  ctx.stroke();

  // Electric motor stator housing with copper winding accents
  ctx.fillStyle = '#3c3a37';
  ctx.strokeStyle = '#6f6a63';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -4, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Exposed copper coils visible inside housing vents
  ctx.strokeStyle = '#c96f40';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 27, 0, Math.PI * 2);
  ctx.stroke();

  // Speed-proportional motion blur arc when motor is energized
  if (speedNorm > 0.08) {
    ctx.strokeStyle = `rgba(242, 208, 138, ${(0.18 + speedNorm * 0.48).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 22, angle, angle + Math.PI * (0.4 + speedNorm * 0.9));
    ctx.stroke();
  }

  // Rotating mechanical brass gear / flywheel rotor
  ctx.save();
  ctx.translate(0, -4);
  ctx.rotate(angle);

  const teeth = 8;
  ctx.fillStyle = '#d4a853';
  ctx.strokeStyle = '#6b4f1b';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < teeth; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / teeth);
    ctx.fillRect(-3.5, -24, 7, 6);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotor spokes so rotation speed is visually unmistakable
  ctx.strokeStyle = '#2b1e12';
  ctx.lineWidth = 3;
  for (let s = 0; s < 3; s++) {
    const sa = (s * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * 16, Math.sin(sa) * 16);
    ctx.stroke();
  }

  // Center shaft nut
  ctx.fillStyle = '#f2e8d5';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Label & live voltage split badge
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e8d5';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(label, 0, 42);

  ctx.fillStyle = speedNorm > 0.55 ? '#6bd48a' : '#d4a853';
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${voltage.toFixed(1)} V`, 0, 68);

  ctx.restore();
}

/**
 * Draws the routed workshop test track and the twin-motor racing rig.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state
 * @param {{ cx: number, cy: number, rx: number, ry: number, trackWidth: number }} track
 */
export function drawWorkshopTrackAndRig(ctx, state, track) {
  const { cx, cy, rx, ry, trackWidth } = track;

  // Outer brass track rim
  ctx.strokeStyle = '#8b692b';
  ctx.lineWidth = trackWidth + 8;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Routed dark walnut/ebony track bed
  ctx.strokeStyle = '#17100b';
  ctx.lineWidth = trackWidth;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Copper power bus centerline groove
  ctx.strokeStyle = 'rgba(201, 111, 64, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Start / Finish gate at bottom straightaway
  const sfX = cx;
  const sfY = cy + ry;
  ctx.strokeStyle = '#f2e8d5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sfX, sfY - trackWidth / 2);
  ctx.lineTo(sfX, sfY + trackWidth / 2);
  ctx.stroke();

  // 6 Brass Calibration Gates around the track
  for (let i = 0; i < 6; i++) {
    const ga = (i * Math.PI) / 3 + Math.PI / 6;
    const gx = cx + rx * Math.cos(ga);
    const gy = cy + ry * Math.sin(ga);
    // Outward normal on ellipse: (cos(ga)/rx, sin(ga)/ry)
    const nx0 = Math.cos(ga) / rx;
    const ny0 = Math.sin(ga) / ry;
    const nLen = Math.hypot(nx0, ny0) || 1;
    const nx = (nx0 / nLen) * (trackWidth * 0.56);
    const ny = (ny0 / nLen) * (trackWidth * 0.56);

    const flash = state.gateStates ? state.gateStates[i] : 0;
    let gateColor = '#d4a853';
    if (flash > 0.05) gateColor = '#6bd48a';
    else if (flash < -0.05) gateColor = '#e06458';

    ctx.strokeStyle = gateColor;
    ctx.lineWidth = flash !== 0 ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(gx - nx, gy - ny);
    ctx.lineTo(gx + nx, gy + ny);
    ctx.stroke();

    // Brass gate posts
    ctx.fillStyle = gateColor;
    ctx.beginPath();
    ctx.arc(gx - nx, gy - ny, 3.2, 0, Math.PI * 2);
    ctx.arc(gx + nx, gy + ny, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dissonant String Tension Hazards
  if (state.hazards) {
    drawDissonantStringHazards(ctx, state, track);
  }

  // Racing Rig
  const rig = state.rig;
  const rigStart = rig.startAnim || 0;
  const t = state.elapsed || 0;
  const idleBreath = Math.sin(t * 2.8);
  const idlePulse = 0.5 + 0.5 * Math.sin(t * 3.4);

  ctx.save();
  ctx.translate(rig.x, rig.y);
  ctx.rotate(rig.heading);

  if (rigStart > 0.01) {
    const wave = Math.sin(rigStart * Math.PI);
    // Subtle launch ripple behind rear wheels
    ctx.strokeStyle = `rgba(255, 210, 106, ${(rigStart * 0.65).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-14, 0, 8 + (1 - rigStart) * 14, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    // Gentle forward launch stretch
    ctx.scale(1 + wave * 0.12, 1 - wave * 0.08);
  } else {
    // Subtle alive idle breathing & gentle engine hum
    ctx.scale(1 + idleBreath * 0.02, 1 - idleBreath * 0.02);
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-15, -9, 32, 22, 5);
  ctx.fill();

  // Twin rear drive wheels
  ctx.fillStyle = '#2d2622';
  ctx.fillRect(-13, -13, 10, 4);
  ctx.fillRect(-13, 9, 10, 4);

  // Mahogany & brass rig chassis
  ctx.fillStyle = rig.hitFlash > 0.1 ? '#e06458' : '#a85d34';
  ctx.strokeStyle = rig.hitFlash > 0.1 ? '#ffd0a6' : '#d4a853';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 20, 5);
  ctx.fill();
  ctx.stroke();

  // Forward nose cone / copper pickup shoe
  ctx.fillStyle = '#f0cc7a';
  ctx.beginPath();
  ctx.moveTo(15, -5);
  ctx.lineTo(20, 0);
  ctx.lineTo(15, 5);
  ctx.closePath();
  ctx.fill();

  // Tolerance status LED on rig roof with soft breathing halo
  const ledColor = rig.inTolerance ? '#6bd48a' : '#e06458';
  ctx.fillStyle = rig.inTolerance
    ? `rgba(107, 212, 138, ${(0.18 + idlePulse * 0.25).toFixed(2)})`
    : `rgba(224, 100, 88, ${(0.22 + idlePulse * 0.28).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(-2, 0, 6.2 + idlePulse * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ledColor;
  ctx.beginPath();
  ctx.arc(-2, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Floating gate crossing feedback toast
  if (state.gateFeedback && state.gateFeedback.ttl > 0) {
    const alpha = Math.min(1, state.gateFeedback.ttl * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = state.gateFeedback.color;
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.gateFeedback.text, cx, cy - ry - 32);
    ctx.restore();
  }
}

function drawDissonantStringHazards(ctx, state, track) {
  const t = state.elapsed || 0;
  const rigTheta = state.rig?.lastTheta ?? 0;

  for (const hazard of state.hazards) {
    const seg = getHazardSegment(hazard, track);
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    // Perpendicular unit vector along track tangent for waveform oscillation
    const px = -dy / len;
    const py = dx / len;

    const armed = hazard.isArmed !== false && hazard.cooldown <= 0;
    const pulse = 0.55 + 0.45 * Math.sin(t * 7.5 + hazard.theta);
    const amp = armed
      ? (3.5 + hazard.tension * 3.5) * (hazard.hitFlash > 0 ? 1.8 : 1.0)
      : 1.8 + 1.5 * Math.sin(t * 14);

    // Proximity approach telegraph when rig is within ~0.85 rad ahead of hazard
    const twoPi = Math.PI * 2;
    const ahead = (((hazard.theta - rigTheta) % twoPi) + twoPi) % twoPi;
    if (ahead > 0.08 && ahead < 0.85) {
      ctx.strokeStyle = armed ? 'rgba(255, 134, 104, 0.45)' : 'rgba(242, 208, 138, 0.5)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(seg.x1 - px * 16, seg.y1 - py * 16);
      ctx.lineTo(seg.x2 - px * 16, seg.y2 - py * 16);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Glow aura: amber telegraph vs crimson armed tension
    if (!armed) {
      ctx.strokeStyle = `rgba(242, 208, 138, ${(0.18 + pulse * 0.22).toFixed(2)})`;
      ctx.lineWidth = 6;
    } else {
      ctx.strokeStyle =
        hazard.hitFlash > 0.1
          ? 'rgba(255, 110, 90, 0.65)'
          : `rgba(224, 100, 88, ${(0.22 + pulse * 0.24).toFixed(2)})`;
      ctx.lineWidth = 8;
    }
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Vibrating multi-harmonic sine-wave string
    ctx.strokeStyle =
      hazard.hitFlash > 0.1 ? '#fff1d6' : armed ? '#ff8668' : '#f2d08a';
    ctx.lineWidth = armed ? 2.3 : 1.6;
    ctx.beginPath();
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const env = Math.sin(u * Math.PI); // Zero displacement at anchor pegs
      const wave =
        Math.sin(u * Math.PI * 3 + t * hazard.freq) * 0.65 +
        Math.sin(u * Math.PI * 5 - t * hazard.freq * 1.37) * 0.35;
      const offset = env * wave * amp;
      const wx = seg.x1 + dx * u + px * offset;
      const wy = seg.y1 + dy * u + py * offset;
      if (s === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Brass anchor pegs
    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.arc(seg.x1, seg.y1, 3.2, 0, Math.PI * 2);
    ctx.arc(seg.x2, seg.y2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Pitch / tension warning badge near outer peg (with charge ring during telegraph)
    const warnX = seg.x2 + seg.nx * 14;
    const warnY = seg.y2 + seg.ny * 14;
    if (!armed && typeof hazard.telegraphRatio === 'number') {
      ctx.strokeStyle = '#f2d08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(warnX, warnY, 9.5, -Math.PI / 2, -Math.PI / 2 + hazard.telegraphRatio * Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = armed
      ? `rgba(224, 100, 88, ${(0.65 + pulse * 0.35).toFixed(2)})`
      : 'rgba(232, 168, 74, 0.85)';
    ctx.beginPath();
    ctx.arc(warnX, warnY, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#140c08';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(armed ? '!' : '•', warnX, warnY + 0.5);
    ctx.textBaseline = 'alphabetic';
  }
}
