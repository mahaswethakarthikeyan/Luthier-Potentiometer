const MAX_PARTICLES = 80;

function pushParticle(state, p) {
  if (!state.juiceEnabled) return;
  if (state.particles.length >= MAX_PARTICLES) {
    state.particles.shift();
  }
  state.particles.push(p);
}

/**
 * Spawns wood-shaving curls and copper sparks when sliding fast along the fret/wiper rail.
 */
export function spawnFretSlideParticles(state, x, y, direction) {
  if (!state.juiceEnabled) return;
  const count = 2;
  for (let i = 0; i < count; i++) {
    const isShaving = i % 2 === 0;
    pushParticle(state, {
      kind: isShaving ? 'shaving' : 'spark',
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 12,
      vx: -direction * (35 + Math.random() * 55) + (Math.random() - 0.5) * 30,
      vy: -28 - Math.random() * 45,
      size: isShaving ? 3.5 + Math.random() * 2.5 : 2 + Math.random() * 1.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      life: 0.42 + Math.random() * 0.25,
      maxLife: 0.65,
      color: isShaving ? '#e8cf9d' : '#ffe0a3',
    });
  }
}

/**
 * Spawns rising musical note glyphs and brass sparks when chaining combos.
 */
export function spawnComboNoteParticles(state, x, y, combo) {
  if (!state.juiceEnabled) return;
  const noteCount = Math.min(4, 1 + Math.floor(combo / 2));
  for (let i = 0; i < noteCount; i++) {
    pushParticle(state, {
      kind: 'note',
      x: x + (Math.random() - 0.5) * 26,
      y: y - 6 + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 36,
      vy: -42 - Math.random() * 34,
      size: 14 + Math.min(4, combo),
      rot: 0,
      vRot: 0,
      life: 0.75 + Math.random() * 0.25,
      maxLife: 1.0,
      color: combo >= 3 ? '#6bd48a' : '#d4a853',
      glyph: i % 2 === 0 ? '♪' : '♫',
    });
  }
}

/**
 * Spawns dissonant red/amber sparks on string tension hazard collision.
 */
export function spawnHazardSparkParticles(state, x, y) {
  if (!state.juiceEnabled) return;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 55 + Math.random() * 80;
    pushParticle(state, {
      kind: 'spark',
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      size: 2.2 + Math.random() * 2,
      rot: 0,
      vRot: 0,
      life: 0.35 + Math.random() * 0.2,
      maxLife: 0.55,
      color: i % 2 === 0 ? '#ff8668' : '#ffd0a6',
    });
  }
}

/**
 * Spawns celebratory emerald/brass sparks and musical notes when completing a level.
 */
export function spawnLevelCompleteParticles(state, x, y) {
  if (!state.juiceEnabled) return;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
    const speed = 70 + Math.random() * 110;
    const isNote = i % 5 === 0;
    pushParticle(state, {
      kind: isNote ? 'note' : 'spark',
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 14,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - (isNote ? 25 : 0),
      size: isNote ? 18 : 2.5 + Math.random() * 2.2,
      rot: 0,
      vRot: 0,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      color: i % 2 === 0 ? '#7ef0a0' : '#ffd26a',
      glyph: i % 2 === 0 ? '♪' : '♫',
    });
  }
}

export function updateParticles(state, dt) {
  if (!state.particles || state.particles.length === 0) return;

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;

    if (p.kind === 'shaving') {
      p.vy += 120 * dt;
    } else if (p.kind === 'spark') {
      p.vx *= Math.max(0, 1 - dt * 2.5);
      p.vy *= Math.max(0, 1 - dt * 2.5);
    }
  }
}

export function drawParticles(ctx, state) {
  if (!state.juiceEnabled || !state.particles || state.particles.length === 0) return;

  ctx.save();
  for (const p of state.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;

    if (p.kind === 'note') {
      ctx.fillStyle = p.color;
      ctx.font = `700 ${p.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.glyph, p.x, p.y);
    } else if (p.kind === 'shaving') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 1.25);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
