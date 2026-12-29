(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;

  // Game state: "title" | "howto" | "playing" | "paused" | "finished" | "gameover"
  let gameState = "title";
  let time = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let cleanPasses = 0;
  let lap = 1;
  let totalLaps = 1;
  let timeLeft = 60.0;
  let elapsedTime = 0;
  let lastProgressX = 0;
  let gameOverReason = "";

  let currentLevel = {
    number: 1,
    name: "Beginner Workshop",
  };

  const track = {
    y: H * 0.52,
    h: H * 0.38,
    startX: 110,
    finishX: W - 115,
  };

  const checkpoints = [
    { x: 420, targetM1: 50, tolerance: 15, passed: false, matched: false },
    { x: 760, targetM1: 60, tolerance: 15, passed: false, matched: false },
  ];

  let feedbackBanner = { text: "", color: "#10b981", timer: 0 };

  function applyLevelConfig(levelNum) {
    if (levelNum === 5) {
      currentLevel = { number: 5, name: "Drumbeat Speedway" };
      track.y = H * 0.54;
      track.h = H * 0.34;
      totalLaps = 2;
      timeLeft = 75.0;
      obstacles.length = 0;
      obstacles.push(
        { x: 280, y: track.y + 30, baseY: track.y + 55, range: 28, speed: 1.0, phase: 0, w: 48, h: 48, color: "#dc2626", label: "DRUM", isDrum: true, hitTimer: 0 },
        { x: 570, y: track.y + 30, baseY: track.y + track.h - 100, range: 28, speed: 1.0, phase: 2.1, w: 48, h: 48, color: "#d97706", label: "DRUM", isDrum: true, hitTimer: 0 },
        { x: 860, y: track.y + 30, baseY: track.y + 55, range: 28, speed: 1.0, phase: 4.2, w: 48, h: 48, color: "#dc2626", label: "DRUM", isDrum: true, hitTimer: 0 }
      );
      checkpoints.length = 0;
      checkpoints.push(
        { x: 420, targetM1: 50, tolerance: 14, note: "🥁", passed: false, matched: false },
        { x: 740, targetM1: 60, tolerance: 14, note: "🥁", passed: false, matched: false }
      );
    } else if (levelNum === 4) {
      currentLevel = { number: 4, name: "Neon Music Raceway" };
      track.y = H * 0.54;
      track.h = H * 0.34;
      totalLaps = 1;
      timeLeft = 60.0;
      obstacles.length = 0;
      obstacles.push(
        { x: 270, y: track.y + 30, baseY: track.y + 50, range: 30, speed: 1.4, phase: 0, w: 18, h: 64, color: "#22d3ee", label: "LIGHT", isLightBarrier: true, hitTimer: 0 },
        { x: 560, y: track.y + 30, baseY: track.y + track.h - 95, range: 30, speed: 1.5, phase: 2.0, w: 18, h: 64, color: "#f472b6", label: "LIGHT", isLightBarrier: true, hitTimer: 0 },
        { x: 850, y: track.y + 30, baseY: track.y + 50, range: 30, speed: 1.4, phase: 4.0, w: 18, h: 64, color: "#a855f7", label: "LIGHT", isLightBarrier: true, hitTimer: 0 }
      );
      checkpoints.length = 0;
      checkpoints.push(
        { x: 370, baseX: 370, moveRange: 24, movePhase: 0, targetM1: 50, tolerance: 15, note: "♫", passed: false, matched: false },
        { x: 640, baseX: 640, moveRange: 24, movePhase: 1.5, targetM1: 45, tolerance: 15, note: "♪", passed: false, matched: false },
        { x: 920, baseX: 920, moveRange: 24, movePhase: 3.0, targetM1: 55, tolerance: 15, note: "♫", passed: false, matched: false }
      );
    } else if (levelNum === 3) {
      currentLevel = { number: 3, name: "Melody Challenge" };
      track.y = H * 0.54;
      track.h = H * 0.34;
      totalLaps = 1;
      timeLeft = 60.0;
      obstacles.length = 0;
      obstacles.push(
        { x: 260, y: track.y + 24, w: 64, h: 42, color: "#8b5a2b", label: "Bench", hitTimer: 0 },
        { x: 560, y: track.y + track.h - 68, w: 64, h: 42, color: "#a0522d", label: "Crate", hitTimer: 0 },
        { x: 850, y: track.y + 26, w: 64, h: 42, color: "#6b4423", label: "Stand", hitTimer: 0 }
      );
      checkpoints.length = 0;
      checkpoints.push(
        { x: 310, targetM1: 50, tolerance: 12, note: "♪ C4", passed: false, matched: false },
        { x: 500, targetM1: 40, tolerance: 12, note: "♫ D4", passed: false, matched: false },
        { x: 700, targetM1: 60, tolerance: 12, note: "♪ E4", passed: false, matched: false },
        { x: 900, targetM1: 50, tolerance: 12, note: "♫ G4", passed: false, matched: false }
      );
    } else if (levelNum === 2) {
      currentLevel = { number: 2, name: "Advanced Soundboard" };
      track.y = H * 0.56;
      track.h = H * 0.30;
      totalLaps = 1;
      timeLeft = 52.0;
      obstacles.length = 0;
      obstacles.push(
        { x: 240, y: track.y + 30, baseY: track.y + 55, range: 32, speed: 1.5, phase: 0, w: 62, h: 40, color: "#8b5a2b", label: "Bench", hitTimer: 0 },
        { x: 455, y: track.y + 40, baseY: track.y + track.h * 0.5 - 34, range: 36, speed: 1.7, phase: 1.5, w: 16, h: 68, color: "#c026d3", label: "String", isString: true, hitTimer: 0 },
        { x: 675, y: track.y + 30, baseY: track.y + track.h - 90, range: 32, speed: 1.5, phase: 3.1, w: 62, h: 40, color: "#a0522d", label: "Crate", hitTimer: 0 },
        { x: 895, y: track.y + 40, baseY: track.y + track.h * 0.5 - 34, range: 36, speed: 1.7, phase: 4.5, w: 16, h: 68, color: "#e11d48", label: "String", isString: true, hitTimer: 0 }
      );
      checkpoints.length = 0;
      checkpoints.push(
        { x: 290, targetM1: 45, tolerance: 12, passed: false, matched: false },
        { x: 490, targetM1: 60, tolerance: 12, passed: false, matched: false },
        { x: 690, targetM1: 35, tolerance: 12, passed: false, matched: false },
        { x: 890, targetM1: 55, tolerance: 12, passed: false, matched: false }
      );
    } else if (isWin && currentLevel.number === 3) {
      drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
        currentLevel = { number: 4, name: "Neon Music Raceway" };
        resetRace();
      });
      drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
        resetRace();
      });
      drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
        currentLevel = { number: 1, name: "Beginner Workshop" };
        gameState = "title";
      });
    } else {
      currentLevel = { number: 1, name: "Beginner Workshop" };
      track.y = H * 0.52;
      track.h = H * 0.38;
      totalLaps = 1;
      timeLeft = 60.0;
      obstacles.length = 0;
      obstacles.push(
        { x: 280, y: track.y + 30, w: 68, h: 46, color: "#8b5a2b", label: "Bench", hitTimer: 0 },
        { x: 560, y: track.y + track.h - 76, w: 68, h: 46, color: "#a0522d", label: "Crate", hitTimer: 0 },
        { x: 860, y: track.y + 34, w: 68, h: 46, color: "#6b4423", label: "Stand", hitTimer: 0 }
      );
      checkpoints.length = 0;
      checkpoints.push(
        { x: 420, targetM1: 50, tolerance: 15, passed: false, matched: false },
        { x: 760, targetM1: 60, tolerance: 15, passed: false, matched: false }
      );
    }
  }

  function resetRace() {
    applyLevelConfig(currentLevel.number);
    player.x = track.startX;
    player.y = track.y + track.h * 0.5;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    particles.length = 0;
    score = 0;
    combo = 0;
    bestCombo = 0;
    cleanPasses = 0;
    lap = 1;
    elapsedTime = 0;
    lastProgressX = track.startX;
    feedbackBanner.timer = 0;
    gameOverReason = "";
    mouse.down = false;
    activeSlider = null;
    player.hitFlash = 0;
    gameState = "playing";
  }

  // Clickable UI buttons registry (populated during render for current state)
  let uiButtons = [];

  function registerButton(id, x, y, w, h, onClick) {
    uiButtons.push({ id, x, y, w, h, onClick });
  }

  function getButtonAt(mx, my) {
    for (let i = uiButtons.length - 1; i >= 0; i--) {
      const b = uiButtons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  // Input tracking
  const keys = Object.create(null);
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if ((gameState === "title" || gameState === "finished" || gameState === "gameover") && (e.code === "Space" || e.code === "Enter")) {
      resetRace();
    } else if (gameState === "howto" && e.code === "Escape") {
      gameState = "title";
    } else if (gameState === "playing" && (e.code === "KeyP" || e.code === "Escape")) {
      mouse.down = false;
      activeSlider = null;
      gameState = "paused";
    } else if (gameState === "paused" && (e.code === "KeyP" || e.code === "Escape")) {
      gameState = "playing";
    } else if ((gameState === "playing" || gameState === "paused") && e.code === "KeyR") {
      resetRace();
    }
  });
  window.addEventListener("blur", () => {
    for (const k in keys) keys[k] = false;
    mouse.down = false;
    activeSlider = null;
  });
  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  // Mouse state (in canvas coordinates)
  const mouse = {
    x: W * 0.5,
    y: H * 0.68,
    down: false,
  };

  // Potentiometer sliders (combined voltage always equals 100%)
  const potPanel = {
    x: W - 328,
    y: 16,
    w: 310,
    h: 126,
  };
  const sliders = [
    {
      id: "m1",
      label: "Motor 1 (L)",
      x: potPanel.x + 16,
      y: potPanel.y + 46,
      w: 190,
      h: 12,
      value: 50, // percentage 0..100
      color: "#38bdf8",
    },
    {
      id: "m2",
      label: "Motor 2 (R)",
      x: potPanel.x + 16,
      y: potPanel.y + 92,
      w: 190,
      h: 12,
      value: 50, // percentage 0..100
      color: "#f59e0b",
    },
  ];
  let activeSlider = null;

  function setSliderValue(sliderIndex, pct) {
    const clamped = Math.round(Math.max(0, Math.min(100, pct)));
    const otherIndex = sliderIndex === 0 ? 1 : 0;
    sliders[sliderIndex].value = clamped;
    sliders[otherIndex].value = 100 - clamped;
  }

  function getSliderAt(mx, my) {
    for (let i = 0; i < sliders.length; i++) {
      const s = sliders[i];
      if (mx >= s.x - 12 && mx <= s.x + s.w + 12 && my >= s.y - 16 && my <= s.y + s.h + 16) {
        return i;
      }
    }
    return null;
  }

  function updateSliderFromMouse(mx) {
    if (activeSlider === null) return;
    const s = sliders[activeSlider];
    const ratio = (mx - s.x) / s.w;
    setSliderValue(activeSlider, ratio * 100);
  }

  function updateMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
  }

  canvas.addEventListener("mousemove", (e) => {
    updateMousePos(e);
    if (activeSlider !== null) {
      updateSliderFromMouse(mouse.x);
    }
    const overBtn = getButtonAt(mouse.x, mouse.y) !== null;
    const overSlider = gameState === "playing" && getSliderAt(mouse.x, mouse.y) !== null;
    canvas.style.cursor = overBtn || overSlider ? "pointer" : "default";
  });
  canvas.addEventListener("mousedown", (e) => {
    updateMousePos(e);
    const btn = getButtonAt(mouse.x, mouse.y);
    if (btn) {
      btn.onClick();
      return;
    }
    if (gameState === "playing") {
      const hit = getSliderAt(mouse.x, mouse.y);
      if (hit !== null) {
        activeSlider = hit;
        updateSliderFromMouse(mouse.x);
        return;
      }
      mouse.down = true;
    }
  });
  window.addEventListener("mouseup", () => {
    mouse.down = false;
    activeSlider = null;
  });
  canvas.addEventListener("mouseleave", () => {
    mouse.down = false;
    activeSlider = null;
  });

  // Three simple, well-spaced, stationary obstacles on the wide Beginner Workshop track
  const obstacles = [
    { x: 280, y: track.y + 30, w: 68, h: 46, color: "#8b5a2b", label: "Bench", hitTimer: 0 },
    { x: 560, y: track.y + track.h - 76, w: 68, h: 46, color: "#a0522d", label: "Crate", hitTimer: 0 },
    { x: 860, y: track.y + 34, w: 68, h: 46, color: "#6b4423", label: "Stand", hitTimer: 0 },
  ];

  // Particles for motor exhaust / wood dust / musical sparkles
  const particles = [];

  function spawnParticle(x, y, vx, vy, color, size, life) {
    particles.push({ x, y, vx, vy, color, size, life, maxLife: life });
  }

  // Player vehicle with two motors
  const player = {
    x: track.startX,
    y: track.y + track.h * 0.5,
    vx: 0,
    vy: 0,
    angle: 0,
    hitFlash: 0,
    width: 116,
    height: 54,
    motorLeft: {
      power: 0,
      targetPower: 0,
      spin: 0,
      heat: 0,
    },
    motorRight: {
      power: 0,
      targetPower: 0,
      spin: 0,
      heat: 0,
    },
  };

  // Floating dust motes in workshop sunlight
  const dustMotes = Array.from({ length: 34 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (H * 0.78),
    r: 1 + Math.random() * 2.2,
    speed: 8 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
  }));

  // --- Drawing Helpers ---

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawWorkshopBackground() {
    // 1. Warm sunlit workshop wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    wallGrad.addColorStop(0, "#f6d8ae");
    wallGrad.addColorStop(0.55, "#e6b47e");
    wallGrad.addColorStop(1, "#c7854b");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H * 0.78);

    // Subtle vertical wood paneling lines
    ctx.strokeStyle = "rgba(120, 62, 24, 0.14)";
    ctx.lineWidth = 2;
    for (let x = 40; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H * 0.78);
      ctx.stroke();
    }

    // 2. Large sunlit workshop window (left-center)
    const winX = 70;
    const winY = 48;
    const winW = 210;
    const winH = 220;

    // Sky outside window
    const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    skyGrad.addColorStop(0, "#5ec8f2");
    skyGrad.addColorStop(1, "#b6ebff");
    ctx.fillStyle = skyGrad;
    roundRect(winX, winY, winW, winH, 8);
    ctx.fill();

    // Window frame & mullions
    ctx.strokeStyle = "#5c3317";
    ctx.lineWidth = 10;
    roundRect(winX, winY, winW, winH, 8);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2);
    ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();

    // Sunbeams diagonal
    ctx.save();
    ctx.fillStyle = "rgba(255, 247, 205, 0.16)";
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + winW, winY);
    ctx.lineTo(winX + winW + 280, H * 0.78);
    ctx.lineTo(winX + 120, H * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Colourful Pegboard with Luthier Tools (center-right)
    const pegX = 340;
    const pegY = 58;
    const pegW = 360;
    const pegH = 210;
    ctx.fillStyle = "#3f6e73";
    roundRect(pegX, pegY, pegW, pegH, 10);
    ctx.fill();
    ctx.strokeStyle = "#26474a";
    ctx.lineWidth = 5;
    roundRect(pegX, pegY, pegW, pegH, 10);
    ctx.stroke();

    // Pegboard holes
    ctx.fillStyle = "rgba(20, 38, 40, 0.45)";
    for (let px = pegX + 22; px < pegX + pegW - 14; px += 24) {
      for (let py = pegY + 22; py < pegY + pegH - 14; py += 24) {
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hanging tools on pegboard: Saw, Chisels, Clamps, Tuning Fork
    // Hand saw
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(pegX + 44, pegY + 46);
    ctx.lineTo(pegX + 68, pegY + 46);
    ctx.lineTo(pegX + 62, pegY + 165);
    ctx.lineTo(pegX + 48, pegY + 165);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d9534f";
    roundRect(pegX + 40, pegY + 28, 32, 24, 6);
    ctx.fill();

    // Chisels (3 colourful handles)
    const chiselColors = ["#e07a5f", "#f2cc8f", "#81b29a"];
    chiselColors.forEach((col, i) => {
      const cx = pegX + 115 + i * 32;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - 3, pegY + 86, 6, 66);
      ctx.fillStyle = col;
      roundRect(cx - 7, pegY + 44, 14, 44, 5);
      ctx.fill();
    });

    // F-clamp
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pegX + 245, pegY + 40);
    ctx.lineTo(pegX + 245, pegY + 165);
    ctx.moveTo(pegX + 245, pegY + 45);
    ctx.lineTo(pegX + 285, pegY + 45);
    ctx.moveTo(pegX + 245, pegY + 115);
    ctx.lineTo(pegX + 285, pegY + 115);
    ctx.stroke();
    ctx.fillStyle = "#e76f51";
    roundRect(pegX + 280, pegY + 110, 14, 34, 4);
    ctx.fill();

    // 4. Hanging Acoustic Instruments (right side)
    drawHangingGuitar(810, 125, "#d97706", "#78350f", 1.0);
    drawHangingGuitar(955, 138, "#b91c1c", "#450a0a", 0.88);
    drawHangingGuitar(1085, 128, "#0f766e", "#134e4a", 0.94);

    // 5. Shelf with colourful varnish/stain jars
    ctx.fillStyle = "#7c4724";
    roundRect(330, 315, 380, 16, 4);
    ctx.fill();
    const jarColors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7", "#ec4899"];
    jarColors.forEach((col, i) => {
      const jx = 355 + i * 58;
      const jy = 277;
      ctx.fillStyle = col;
      roundRect(jx, jy, 28, 38, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(jx + 5, jy + 6, 5, 24);
      ctx.fillStyle = "#475569";
      roundRect(jx + 4, jy - 6, 20, 8, 2);
      ctx.fill();
    });

    // 6. Workshop Floor & Workbench
    const floorGrad = ctx.createLinearGradient(0, H * 0.78, 0, H);
    floorGrad.addColorStop(0, "#7c4a27");
    floorGrad.addColorStop(1, "#4a2914");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    // Floorboards
    ctx.strokeStyle = "rgba(35, 16, 6, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.78);
    ctx.lineTo(W, H * 0.78);
    ctx.stroke();

    for (let fy = H * 0.84; fy < H; fy += 34) {
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(W, fy);
      ctx.stroke();
    }

    // Floating dust motes in sunlight
    dustMotes.forEach((m) => {
      const mx = (m.x + time * m.speed) % W;
      const my = m.y + Math.sin(time * 1.4 + m.phase) * 8;
      ctx.fillStyle = "rgba(255, 248, 214, 0.45)";
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Extra detailed workshop scenery for Level 2: Advanced Soundboard
    if (currentLevel.number === 2) {
      // Soundboard bracing blueprint pinned to wall
      ctx.fillStyle = "#1e3a8a";
      roundRect(745, 245, 110, 74, 4);
      ctx.fill();
      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(800, 282, 20, 0, Math.PI * 2);
      ctx.moveTo(765, 260);
      ctx.lineTo(835, 304);
      ctx.moveTo(765, 304);
      ctx.lineTo(835, 260);
      ctx.stroke();

      // Warm workshop string lights along top
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.quadraticCurveTo(W * 0.5, 42, W, 18);
      ctx.stroke();
      for (let lx = 80; lx < W; lx += 140) {
        const ly = 22 + Math.sin((lx / W) * Math.PI) * 14;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(lx, ly, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHangingGuitar(x, y, bodyColor, trimColor, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Wall hook
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(0, -82, 6, 0, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.fillStyle = "#5c3317";
    roundRect(-7, -75, 14, 85, 3);
    ctx.fill();

    // Headstock
    ctx.fillStyle = trimColor;
    roundRect(-11, -92, 22, 20, 4);
    ctx.fill();

    // Body (upper & lower bout)
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(0, 22, 28, 0, Math.PI * 2);
    ctx.arc(0, 60, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Soundhole
    ctx.fillStyle = "#1e120b";
    ctx.beginPath();
    ctx.arc(0, 32, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bridge
    ctx.fillStyle = "#29170b";
    roundRect(-14, 62, 28, 7, 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMotor(mx, my, motor, label) {
    ctx.save();
    ctx.translate(mx, my);

    // Motor housing
    ctx.fillStyle = "#334155";
    roundRect(-18, -16, 36, 32, 8);
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    roundRect(-18, -16, 36, 32, 8);
    ctx.stroke();

    // Copper coil accents
    ctx.fillStyle = "#d97706";
    ctx.fillRect(-12, -10, 6, 20);
    ctx.fillRect(6, -10, 6, 20);

    // Spinning rotor / wheel hub
    ctx.save();
    ctx.rotate(motor.spin);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = motor.power > 0.1 ? "#38bdf8" : "#475569";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();

    // Motor status LED
    const glow = Math.min(1, Math.abs(motor.power));
    ctx.fillStyle = glow > 0.1 ? `rgba(56, 189, 248, ${0.4 + glow * 0.6})` : "#64748b";
    ctx.beginPath();
    ctx.arc(0, -21, 4, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, 28);

    ctx.restore();
  }

  function drawPlayerVehicle() {
    const bob = gameState === "playing" ? Math.sin(time * 6) * 2.5 : 0;
    const shakeX = player.hitFlash > 0 ? Math.sin(time * 55) * 4 : 0;
    ctx.save();
    ctx.translate(player.x + shakeX, player.y + bob);
    ctx.rotate(player.angle);

    // Shadow on floor
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 34, 62, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Acoustic wooden chassis
    const bodyGrad = ctx.createLinearGradient(0, -26, 0, 26);
    bodyGrad.addColorStop(0, player.hitFlash > 0 ? "#fca5a5" : "#fbbf24");
    bodyGrad.addColorStop(0.5, player.hitFlash > 0 ? "#ef4444" : "#d97706");
    bodyGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = bodyGrad;
    roundRect(-player.width / 2, -player.height / 2, player.width, player.height, 16);
    ctx.fill();

    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 3;
    roundRect(-player.width / 2, -player.height / 2, player.width, player.height, 16);
    ctx.stroke();

    // Subtle acoustic string lines & brass tailpiece
    ctx.strokeStyle = "rgba(254, 243, 199, 0.45)";
    ctx.lineWidth = 1;
    for (let sy = -8; sy <= 8; sy += 8) {
      ctx.beginPath();
      ctx.moveTo(-40, sy);
      ctx.lineTo(38, sy);
      ctx.stroke();
    }
    ctx.fillStyle = "#fde047";
    roundRect(38, -10, 8, 20, 2);
    ctx.fill();

    // Warm front headlight glow
    ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
    ctx.beginPath();
    ctx.arc(player.width / 2 + 4, 0, 10, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.fill();

    // Soundhole / potentiometer dial in the center
    ctx.fillStyle = "#1e120b";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Potentiometer needle
    const avgPower = (player.motorLeft.power + player.motorRight.power) * 0.5;
    const needleAngle = -Math.PI * 0.75 + avgPower * Math.PI * 1.5;
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAngle) * 10, Math.sin(needleAngle) * 10);
    ctx.stroke();

    // Two Motors (Left & Right)
    drawMotor(-46, 20, player.motorLeft, "M1");
    drawMotor(46, 20, player.motorRight, "M2");

    ctx.restore();
  }

  function drawHUD() {
    // Top-left title badge
    ctx.fillStyle = "rgba(24, 15, 10, 0.76)";
    roundRect(18, 16, 290, 56, 10);
    ctx.fill();
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2;
    roundRect(18, 16, 290, 56, 10);
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Luthier Potentiometer", 34, 42);

    ctx.fillStyle = "#fcd34d";
    ctx.font = "bold 12px sans-serif";
    const lapTag = totalLaps > 1 ? `  (Lap ${lap}/${totalLaps})` : "";
    ctx.fillText(`LEVEL ${currentLevel.number}: ${currentLevel.name}${lapTag}`, 34, 60);

    // Pause & Instant Restart buttons during gameplay
    if (gameState === "playing" || gameState === "paused") {
      drawButton("pauseBtn", 318, 16, 92, 34, gameState === "paused" ? "Resume" : "Pause", "#38bdf8", "#082f49", () => {
        if (gameState === "playing") {
          mouse.down = false;
          activeSlider = null;
          gameState = "paused";
        } else if (isWin && currentLevel.number === 3) {
          drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
            currentLevel = { number: 4, name: "Neon Music Raceway" };
            resetRace();
          });
          drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
            resetRace();
          });
          drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
            currentLevel = { number: 1, name: "Beginner Workshop" };
            gameState = "title";
          });
        } else {
          gameState = "playing";
        }
      });
      drawButton("restartBtn", 318, 56, 92, 30, "Restart", "#f59e0b", "#1c1008", () => {
        resetRace();
      });
    }
    // Top-center Score, Combo, Countdown Timer & Track Progress
    const hudW = 360;
    const hudX = W / 2 - hudW / 2;
    ctx.fillStyle = "rgba(24, 15, 10, 0.88)";
    roundRect(hudX, 16, hudW, 74, 12);
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    roundRect(hudX, 16, hudW, 74, 12);
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCORE", hudX + 62, 33);
    ctx.fillText("COMBO", hudX + 180, 33);
    ctx.fillText("TIME LEFT", hudX + 298, 33);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(`${Math.floor(score)}`, hudX + 62, 56);

    ctx.fillStyle = combo > 0 ? "#f59e0b" : "#64748b";
    ctx.fillText(`${combo}x`, hudX + 180, 56);

    ctx.fillStyle = timeLeft <= 10 ? "#ef4444" : "#34d399";
    ctx.fillText(`${Math.max(0, timeLeft).toFixed(1)}s`, hudX + 298, 56);

    // Track Progress bar inside top-center HUD
    const totalDist = Math.max(1, track.finishX - track.startX);
    const prog = Math.max(0, Math.min(1, (player.x - track.startX) / totalDist));
    const pBarX = hudX + 18;
    const pBarY = 68;
    const pBarW = hudW - 96;
    ctx.fillStyle = "#1e293b";
    roundRect(pBarX, pBarY, pBarW, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#10b981";
    roundRect(pBarX, pBarY, pBarW * prog, 8, 4);
    ctx.fill();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(prog * 100)}%`, hudX + hudW - 18, 76);

    // Top-right Potentiometer Sliders & Voltage Display + Balance Indicator
    ctx.fillStyle = "rgba(24, 15, 10, 0.84)";
    roundRect(potPanel.x, potPanel.y, potPanel.w, potPanel.h + 30, 12);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    roundRect(potPanel.x, potPanel.y, potPanel.w, potPanel.h + 30, 12);
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Potentiometers (Total: 100%)", potPanel.x + 16, potPanel.y + 22);

    for (let i = 0; i < sliders.length; i++) {
      const s = sliders[i];
      // Label & voltage percentage
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(s.label, s.x, s.y - 8);

      ctx.fillStyle = s.color;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${s.value}%`, potPanel.x + potPanel.w - 16, s.y + 10);

      // Slider track
      ctx.fillStyle = "#1e293b";
      roundRect(s.x, s.y, s.w, s.h, 6);
      ctx.fill();

      // Slider fill
      const fillW = (s.value / 100) * s.w;
      ctx.fillStyle = s.color;
      roundRect(s.x, s.y, fillW, s.h, 6);
      ctx.fill();

      // Slider knob
      const knobX = s.x + fillW;
      const knobY = s.y + s.h / 2;
      ctx.fillStyle = activeSlider === i ? "#ffffff" : "#f8fafc";
      ctx.beginPath();
      ctx.arc(knobX, knobY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Voltage Balance Indicator
    const diff = Math.abs(sliders[0].value - sliders[1].value);
    let balLabel = "Balanced";
    let balColor = "#10b981";
    if (diff > 40) {
      balLabel = "Unbalanced";
      balColor = "#ef4444";
    } else if (diff > 15) {
      balLabel = "Slight Tilt";
      balColor = "#f59e0b";
    }

    const balY = potPanel.y + potPanel.h + 6;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Voltage Balance:", potPanel.x + 16, balY + 12);

    ctx.fillStyle = balColor;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(balLabel, potPanel.x + potPanel.w - 16, balY + 12);

    // Floating green/gentle feedback banner
    if (feedbackBanner.timer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, feedbackBanner.timer * 1.5);
      ctx.fillStyle = "rgba(24, 15, 10, 0.88)";
      roundRect(W / 2 - 150, 84, 300, 36, 10);
      ctx.fill();
      ctx.strokeStyle = feedbackBanner.color;
      ctx.lineWidth = 2;
      roundRect(W / 2 - 150, 84, 300, 36, 10);
      ctx.stroke();

      ctx.fillStyle = feedbackBanner.color;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(feedbackBanner.text, W / 2, 108);
      ctx.restore();
    }

    // Bottom-center controls hint
    ctx.fillStyle = "rgba(24, 15, 10, 0.68)";
    roundRect(W / 2 - 280, H - 40, 560, 28, 8);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Controls: A/D or Left/Right (W/S Up/Down) | Hold Mouse to steer", W / 2, H - 21);
  }

  function drawMotorBar(x, y, label, power) {
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, x, y + 10);

    const barX = x + 84;
    const barW = 122;
    const barH = 11;
    ctx.fillStyle = "#1e293b";
    roundRect(barX, y, barW, barH, 5);
    ctx.fill();

    const pct = Math.min(1, Math.max(0, Math.abs(power)));
    ctx.fillStyle = power >= 0 ? "#38bdf8" : "#f97316";
    roundRect(barX, y, barW * pct, barH, 5);
    ctx.fill();
  }

  function drawButton(id, x, y, w, h, label, bgColor, textColor, onClick) {
    const hovered = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    ctx.fillStyle = hovered ? "#fde68a" : bgColor;
    roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = "#1c1008";
    ctx.lineWidth = 2;
    roundRect(x, y, w, h, 10);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + 6);

    registerButton(id, x, y, w, h, onClick);
  }

  function drawTitleOverlay() {
    ctx.fillStyle = "rgba(18, 10, 6, 0.62)";
    ctx.fillRect(0, 0, W, H);

    const cardW = 560;
    const cardH = 290;
    const cardX = (W - cardW) / 2;
    const cardY = (H - cardH) / 2 - 10;

    ctx.fillStyle = "rgba(38, 22, 14, 0.95)";
    roundRect(cardX, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    roundRect(cardX, cardY, cardW, cardH, 18);
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 42px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Luthier Potentiometer", W / 2, cardY + 76);

    ctx.fillStyle = "#fcd34d";
    ctx.font = "16px sans-serif";
    ctx.fillText(`Level ${currentLevel.number}: ${currentLevel.name} — Smooth & Beginner-Friendly`, W / 2, cardY + 116);

    drawButton("start", W / 2 - 190, cardY + 168, 175, 50, "Start Game", "#f59e0b", "#1c1008", () => {
      resetRace();
    });
    drawButton("howto", W / 2 + 15, cardY + 168, 175, 50, "How to Play", "#38bdf8", "#082f49", () => {
      gameState = "howto";
    });
  }

  function drawHowToPlayOverlay() {
    ctx.fillStyle = "rgba(18, 10, 6, 0.74)";
    ctx.fillRect(0, 0, W, H);

    const cardW = 680;
    const cardH = 420;
    const cardX = (W - cardW) / 2;
    const cardY = (H - cardH) / 2 - 10;

    ctx.fillStyle = "rgba(38, 22, 14, 0.97)";
    roundRect(cardX, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    roundRect(cardX, cardY, cardW, cardH, 18);
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("How to Play", W / 2, cardY + 50);

    const lines = [
      "• Objective: Pilot your dual-motor craft to the checkered Finish Line before time runs out.",
      "• Keyboard & Mouse: Steer with W/A/S/D or Arrow Keys, or hold Mouse to steer. (P: Pause, R: Restart)",
      "• Potentiometer Sliders: Drag Motor 1 (L) or Motor 2 (R) with the mouse. Total is always 100%.",
      "• Balancing Motors: Match each checkpoint's M1% ± tolerance; keep balanced for top speed.",
      "• Obstacles, Combos & Scoring: Dodge benches, crates & tension strings. Consecutive clean",
      "  checkpoint passes build your Combo for +50 bonus points per streak and extra timer seconds!",
    ];
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "15px sans-serif";
    ctx.textAlign = "left";
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 34, cardY + 104 + idx * 36);
    });

    drawButton("back", W / 2 - 190, cardY + 346, 175, 48, "Main Menu", "#94a3b8", "#0f172a", () => {
      gameState = "title";
    });
    drawButton("startFromHowto", W / 2 + 15, cardY + 346, 175, 48, "Start Game", "#f59e0b", "#1c1008", () => {
      resetRace();
    });
  }

  // --- Update & Main Loop ---

  function update(dt) {
    if (gameState === "paused") {
      return;
    }
    time += dt;

    let throttle = 0;
    let steer = 0;

    if (gameState === "playing") {
      // Slow, comfortable automatic forward racing speed
      const forwardBase = currentLevel.number === 2 ? 94 : (currentLevel.number === 3 ? 88 : 75);
      const m1Scale = sliders[0].value / 100;
      const m2Scale = sliders[1].value / 100;
      const balanceBonus = 1 - Math.abs(m1Scale - m2Scale) * 0.25;
      player.vx += forwardBase * balanceBonus * dt * 3.5;

      if (keys["ArrowUp"] || keys["KeyW"]) throttle += 1;
      if (keys["ArrowDown"] || keys["KeyS"]) throttle -= 1;
      if (keys["ArrowLeft"] || keys["KeyA"]) steer -= 0.5;
      if (keys["ArrowRight"] || keys["KeyD"]) steer += 0.6;

      // Simple mouse controls: hold mouse button to steer smoothly toward cursor
      if (mouse.down) {
        const dx = mouse.x - player.x;
        const dy = mouse.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          steer += Math.max(-0.6, Math.min(0.6, dx / 120));
          throttle += Math.max(-1, Math.min(1, -dy / 90));
        }
      }

      // Countdown timer & score
      elapsedTime += dt;
      timeLeft -= dt;
      if (player.x > lastProgressX) {
        score += (player.x - lastProgressX) * 0.5 * balanceBonus;
        lastProgressX = player.x;
      }

      if (timeLeft <= 0) {
        timeLeft = 0;
        gameOverReason = "Time ran out before reaching the Finish Line!";
        gameState = "gameover";
        player.vx = 0;
        player.vy = 0;
      }

      // Check voltage balance checkpoints (including gently moving checkpoints in Level 4)
      for (const cp of checkpoints) {
        if (cp.moveRange) {
          cp.x = cp.baseX + Math.sin(time * 1.1 + cp.movePhase) * cp.moveRange;
        }
        for (const cp of checkpoints) {
          if (!cp.passed && player.x >= cp.x) {
            cp.passed = true;
            const diff = Math.abs(sliders[0].value - cp.targetM1);
            if (diff <= cp.tolerance) {
              cp.matched = true;
              combo += 1;
              cleanPasses += 1;
              if (combo > bestCombo) bestCombo = combo;
              const isAccurate = diff <= 4;
              const pts = 100 + (combo - 1) * 50 + (isAccurate ? 50 : 0);
              score += pts;
              // Celebratory green/gold sparkle burst for correct voltage
              for (let i = 0; i < 14; i++) {
                const ang = (Math.PI * 2 * i) / 14;
                const spd = 60 + Math.random() * 70;
                spawnParticle(
                  player.x,
                  player.y,
                  Math.cos(ang) * spd,
                  Math.sin(ang) * spd,
                  i % 2 === 0 ? "#10b981" : "#fde047",
                  3.5,
                  0.55
                );
              }
              const accTag = isAccurate ? "Pinpoint! " : "";
              if (combo >= 2) {
                const timeBonus = currentLevel.number === 2 ? 1.5 : 3.0;
                timeLeft += timeBonus;
                feedbackBanner = {
                  text: `${accTag}${combo}x Combo! +${pts} & +${timeBonus}s`,
                  color: "#10b981",
                  timer: 2.5,
                };
              } else if (isWin && currentLevel.number === 3) {
                drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
                  currentLevel = { number: 4, name: "Neon Music Raceway" };
                  resetRace();
                });
                drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
                  resetRace();
                });
                drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
                  currentLevel = { number: 1, name: "Beginner Workshop" };
                  gameState = "title";
                });
              } else {
                feedbackBanner = {
                  text: `${accTag}Great Balance! +${pts}`,
                  color: "#10b981",
                  timer: 2.2,
                };
              }
            } else if (isWin && currentLevel.number === 3) {
              drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
                currentLevel = { number: 4, name: "Neon Music Raceway" };
                resetRace();
              });
              drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
                resetRace();
              });
              drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
                currentLevel = { number: 1, name: "Beginner Workshop" };
                gameState = "title";
              });
            } else {
              cp.matched = false;
              combo = 0;
              score += 25;
              feedbackBanner = { text: "Close! Keep Going +25", color: "#fcd34d", timer: 2.0 };
            }
          }
        }

        if (feedbackBanner.timer > 0) {
          feedbackBanner.timer = Math.max(0, feedbackBanner.timer - dt);
        }

        // Check finish line (supports multi-lap in Level 5)
        if (player.x + player.width / 2 >= track.finishX) {
          if (lap < totalLaps) {
            lap += 1;
            player.x = track.startX;
            lastProgressX = track.startX;
            checkpoints.forEach((cp) => {
              cp.passed = false;
              cp.matched = false;
            });
            feedbackBanner = { text: `Lap ${lap}/${totalLaps}! Keep Going!`, color: "#38bdf8", timer: 2.2 };
          } else {
            score += Math.round(timeLeft * 15);
            gameState = "finished";
            player.vx = 0;
            player.vy = 0;
          }
        }
      }

      steer = Math.max(-1, Math.min(1, steer));
      throttle = Math.max(-1, Math.min(1, throttle));

      // Differential drive for two motors weighted by potentiometer voltages
      const leftScale = sliders[0].value / 100;
      const rightScale = sliders[1].value / 100;
      player.motorLeft.targetPower = Math.max(-1, Math.min(1, (throttle + steer * 0.65) * (0.4 + leftScale * 1.2)));
      player.motorRight.targetPower = Math.max(-1, Math.min(1, (throttle - steer * 0.65) * (0.4 + rightScale * 1.2)));

      // Smooth motor response
      player.motorLeft.power += (player.motorLeft.targetPower - player.motorLeft.power) * Math.min(1, dt * 8);
      player.motorRight.power += (player.motorRight.targetPower - player.motorRight.power) * Math.min(1, dt * 8);

      // Spin rotors
      player.motorLeft.spin += (2 + Math.abs(player.motorLeft.power) * 16) * dt;
      player.motorRight.spin += (2 + Math.abs(player.motorRight.power) * 16) * dt;

      // Move vehicle at a slow, comfortable racing speed
      const thrustX = steer * 220;
      const thrustY = -throttle * 240;

      player.vx += thrustX * dt;
      player.vy += thrustY * dt;

      // Friction
      const damping = Math.pow(0.08, dt);
      player.vx *= damping;
      player.vy *= damping;

      player.x += player.vx * dt;
      player.y += player.vy * dt;

      if (player.hitFlash > 0) {
        player.hitFlash = Math.max(0, player.hitFlash - dt);
      }

      // Gentle tilt based on horizontal velocity
      const targetAngle = Math.max(-0.18, Math.min(0.18, player.vx * 0.0006));
      player.angle += (targetAngle - player.angle) * Math.min(1, dt * 10);

      // Keep vehicle inside the game screen
      const halfW = player.width / 2 + 8;
      const halfH = player.height / 2 + 8;
      if (player.x < halfW) {
        player.x = halfW;
        player.vx = 0;
      } else if (player.x > W - halfW) {
        player.x = W - halfW;
        player.vx = 0;
      }
      if (player.y < halfH) {
        player.y = halfH;
        player.vy = 0;
      } else if (player.y > H - halfH) {
        player.y = H - halfH;
        player.vy = 0;
      }

      // Basic AABB collision detection with workshop obstacles
      const pLeft = player.x - player.width / 2;
      const pRight = player.x + player.width / 2;
      const pTop = player.y - player.height / 2;
      const pBottom = player.y + player.height / 2;

      for (const obs of obstacles) {
        if (obs.range && obs.speed) {
          obs.y = obs.baseY + Math.sin(time * obs.speed + obs.phase) * obs.range;
        }
        if (obs.hitTimer > 0) {
          obs.hitTimer = Math.max(0, obs.hitTimer - dt);
        }
        const oLeft = obs.x;
        const oRight = obs.x + obs.w;
        const oTop = obs.y;
        const oBottom = obs.y + obs.h;

        if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
          const overlapLeft = pRight - oLeft;
          const overlapRight = oRight - pLeft;
          const overlapTop = pBottom - oTop;
          const overlapBottom = oBottom - pTop;
          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

          if (minOverlap === overlapLeft) {
            player.x -= overlapLeft;
            player.vx = Math.min(0, player.vx);
          } else if (minOverlap === overlapRight) {
            player.x += overlapRight;
            player.vx = Math.max(0, player.vx);
          } else if (minOverlap === overlapTop) {
            player.y -= overlapTop;
            player.vy = Math.min(0, player.vy);
          } else if (isWin && currentLevel.number === 3) {
            drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
              currentLevel = { number: 4, name: "Neon Music Raceway" };
              resetRace();
            });
            drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
              resetRace();
            });
            drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
              currentLevel = { number: 1, name: "Beginner Workshop" };
              gameState = "title";
            });
          } else {
            player.y += overlapBottom;
            player.vy = Math.max(0, player.vy);
          }

          if (obs.hitTimer <= 0) {
            obs.hitTimer = 0.4;
            player.hitFlash = 0.25;
            feedbackBanner = { text: "Bump! Steer around", color: "#f59e0b", timer: 1.2 };
            for (let i = 0; i < 6; i++) {
              spawnParticle(
                player.x,
                player.y,
                (Math.random() - 0.5) * 120,
                (Math.random() - 0.5) * 120,
                "#fcd34d",
                3,
                0.35
              );
            }
          }
        }
      }

      // Spawn motor particles when motors are active
      if (Math.abs(player.motorLeft.power) > 0.15 && Math.random() < 0.6) {
        spawnParticle(
          player.x - 46,
          player.y + 24,
          (Math.random() - 0.5) * 30,
          35 + Math.random() * 40,
          "#38bdf8",
          2 + Math.random() * 2.5,
          0.45
        );
      }
      if (Math.abs(player.motorRight.power) > 0.15 && Math.random() < 0.6) {
        spawnParticle(
          player.x + 46,
          player.y + 24,
          (Math.random() - 0.5) * 30,
          35 + Math.random() * 40,
          "#f59e0b",
          2 + Math.random() * 2.5,
          0.45
        );
      }

      if (gameState === "finished" && currentLevel.number === 5 && Math.random() < 0.35) {
        // Special victory fireworks animation for completing Level 5
        const colors = ["#fde047", "#38bdf8", "#10b981", "#f472b6", "#fb923c"];
        spawnParticle(
          W * 0.2 + Math.random() * W * 0.6,
          H * 0.2 + Math.random() * H * 0.3,
          (Math.random() - 0.5) * 160,
          (Math.random() - 0.5) * 160,
          colors[Math.floor(Math.random() * colors.length)],
          3 + Math.random() * 3,
          0.9
        );
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
        }
      }
    }

    function drawRacingTrack() {
      // Track surface
      ctx.fillStyle = currentLevel.number === 5 ? "#3b1d14" : (currentLevel.number === 4 ? "#0f172a" : (currentLevel.number === 3 ? "#4c1d24" : "#5c3820"));
      roundRect(40, track.y, W - 80, track.h, 16);
      ctx.fill();

      // Track borders (top & bottom curbs)
      ctx.strokeStyle = currentLevel.number === 5 ? "#fb923c" : (currentLevel.number === 4 ? "#22d3ee" : (currentLevel.number === 3 ? "#fde047" : "#f59e0b"));
      ctx.lineWidth = 4;
      roundRect(40, track.y, W - 80, track.h, 16);
      ctx.stroke();

      if (currentLevel.number === 5) {
        // Rhythmic drumbeat markers & trackside drum decorations
        ctx.strokeStyle = "rgba(251, 146, 60, 0.35)";
        ctx.lineWidth = 3;
        for (let bx = 120; bx < W - 120; bx += 80) {
          ctx.beginPath();
          ctx.moveTo(bx, track.y + 12);
          ctx.lineTo(bx, track.y + track.h - 12);
          ctx.stroke();
        }
      } else if (currentLevel.number === 4) {
        // Glowing neon musical light bars along the track
        for (let lx = 70; lx < W - 70; lx += 54) {
          const pulse = 0.35 + 0.35 * Math.sin(time * 4 + lx * 0.03);
          ctx.fillStyle = `rgba(244, 114, 182, ${pulse})`;
          ctx.fillRect(lx, track.y + 8, 26, 5);
          ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
          ctx.fillRect(lx, track.y + track.h - 13, 26, 5);
        }
        ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(60, track.y + track.h / 2);
        ctx.lineTo(W - 60, track.y + track.h / 2);
        ctx.stroke();
      } else if (currentLevel.number === 3) {
        // Musical staff lines across Level 3 track
        ctx.strokeStyle = "rgba(253, 224, 71, 0.28)";
        ctx.lineWidth = 1.5;
        for (let s = 1; s <= 5; s++) {
          const sy = track.y + (track.h * s) / 6;
          ctx.beginPath();
          ctx.moveTo(60, sy);
          ctx.lineTo(W - 60, sy);
          ctx.stroke();
        }
      } else if (isWin && currentLevel.number === 3) {
        drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 4, name: "Neon Music Raceway" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else {
        // Dashed center lane line
        ctx.save();
        ctx.strokeStyle = "rgba(254, 243, 199, 0.45)";
        ctx.lineWidth = 3;
        ctx.setLineDash([22, 18]);
        ctx.beginPath();
        ctx.moveTo(60, track.y + track.h / 2);
        ctx.lineTo(W - 60, track.y + track.h / 2);
        ctx.stroke();
        ctx.restore();
      }

      // Start line
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.fillRect(track.startX + 40, track.y + 6, 6, track.h - 12);

      // Voltage Balance Checkpoints
      for (const cp of checkpoints) {
        const gateColor = cp.passed ? (cp.matched ? "#10b981" : "#f59e0b") : "#38bdf8";
        ctx.save();
        ctx.strokeStyle = gateColor;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(cp.x, track.y + 6);
        ctx.lineTo(cp.x, track.y + track.h - 6);
        ctx.stroke();
        ctx.restore();

        // Checkpoint badge above track
        ctx.fillStyle = "rgba(24, 15, 10, 0.85)";
        roundRect(cp.x - 68, track.y - 34, 136, 26, 6);
        ctx.fill();
        ctx.strokeStyle = gateColor;
        ctx.lineWidth = 2;
        roundRect(cp.x - 68, track.y - 34, 136, 26, 6);
        ctx.stroke();

        ctx.fillStyle = cp.passed && cp.matched ? "#6ee7b7" : "#fef3c7";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        const prefix = cp.note ? `${cp.note} ` : "";
        const label = cp.passed
          ? (cp.matched ? `${prefix}Balanced! ✓` : `${prefix}Passed`)
          : `${prefix}M1: ${cp.targetM1}% ±${cp.tolerance}%`;
        ctx.fillText(label, cp.x, track.y - 17);
      }

      // Visible checkered Finish Line
      const sq = 14;
      const cols = 2;
      const rows = Math.floor((track.h - 8) / sq);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#1e293b";
          ctx.fillRect(track.finishX + c * sq, track.y + 4 + r * sq, sq, sq);
        }
      }

      // Animated Finish Flagpole
      const wave = Math.sin(time * 5) * 3;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(track.finishX + 10, track.y - 44, 4, 48);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(track.finishX + 14, track.y - 44);
      ctx.lineTo(track.finishX + 52, track.y - 35 + wave);
      ctx.lineTo(track.finishX + 14, track.y - 24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FINISH", track.finishX + 14, track.y - 50);
    }

    function drawObstacles() {
      for (const obs of obstacles) {
        if (obs.isDrum) {
          // Slow-moving drum-shaped obstacle
          const cx = obs.x + obs.w / 2;
          const cy = obs.y + obs.h / 2;
          const r = obs.w / 2;
          ctx.fillStyle = obs.color;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = obs.hitTimer > 0 ? "#ef4444" : "#fef3c7";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = "#fef3c7";
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#451a03";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("DRUM", cx, cy + 4);
        } else if (obs.isLightBarrier) {
          // Simple moving neon light barrier
          ctx.fillStyle = obs.hitTimer > 0 ? "#ef4444" : obs.color;
          roundRect(obs.x, obs.y, obs.w, obs.h, 8);
          ctx.fill();
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 2;
          roundRect(obs.x, obs.y, obs.w, obs.h, 8);
          ctx.stroke();
        } else if (obs.isString) {
          // Dissonant string tension barrier with subtle vibration
          const vib = Math.sin(time * 28) * 2;
          ctx.fillStyle = "rgba(192, 38, 211, 0.25)";
          roundRect(obs.x - 4, obs.y, obs.w + 8, obs.h, 6);
          ctx.fill();

          ctx.strokeStyle = obs.hitTimer > 0 ? "#ef4444" : obs.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w / 2, obs.y);
          ctx.quadraticCurveTo(obs.x + obs.w / 2 + vib, obs.y + obs.h / 2, obs.x + obs.w / 2, obs.y + obs.h);
          ctx.stroke();

          ctx.fillStyle = "#fdf4ff";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("TENSION", obs.x + obs.w / 2, obs.y - 6);
        } else if (isWin && currentLevel.number === 3) {
          drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
            currentLevel = { number: 4, name: "Neon Music Raceway" };
            resetRace();
          });
          drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
            resetRace();
          });
          drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
            currentLevel = { number: 1, name: "Beginner Workshop" };
            gameState = "title";
          });
        } else {
          ctx.fillStyle = obs.color;
          roundRect(obs.x, obs.y, obs.w, obs.h, 8);
          ctx.fill();
          ctx.strokeStyle = obs.hitTimer > 0 ? "#ef4444" : "#3e2210";
          ctx.lineWidth = obs.hitTimer > 0 ? 4 : 3;
          roundRect(obs.x, obs.y, obs.w, obs.h, 8);
          ctx.stroke();

          ctx.fillStyle = "#fde68a";
          ctx.font = "bold 12px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h / 2 + 4);
        }
      }
    }

    function drawPauseOverlay() {
      ctx.fillStyle = "rgba(18, 10, 6, 0.62)";
      ctx.fillRect(0, 0, W, H);

      const cardW = 460;
      const cardH = 250;
      const cardX = (W - cardW) / 2;
      const cardY = (H - cardH) / 2 - 15;

      ctx.fillStyle = "rgba(38, 22, 14, 0.96)";
      roundRect(cardX, cardY, cardW, cardH, 18);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      roundRect(cardX, cardY, cardW, cardH, 18);
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 34px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Game Paused", W / 2, cardY + 64);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "15px sans-serif";
      ctx.fillText(`Level ${currentLevel.number}: ${currentLevel.name}`, W / 2, cardY + 98);

      drawButton("resumeOverlay", W / 2 - 175, cardY + 132, 165, 46, "Resume", "#10b981", "#06281e", () => {
        gameState = "playing";
      });
      drawButton("restartOverlay", W / 2 + 10, cardY + 132, 165, 46, "Restart", "#f59e0b", "#1c1008", () => {
        resetRace();
      });
      drawButton("menuOverlay", W / 2 - 85, cardY + 190, 170, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
        currentLevel = { number: 1, name: "Beginner Workshop" };
        gameState = "title";
      });
    }

    function drawEndOverlay(isWin) {
      ctx.fillStyle = "rgba(18, 10, 6, 0.65)";
      ctx.fillRect(0, 0, W, H);

      const cardW = 560;
      const cardH = isWin && currentLevel.number === 2 ? 300 : 270;
      const cardX = (W - cardW) / 2;
      const cardY = (H - cardH) / 2 - 15;

      ctx.fillStyle = "rgba(38, 22, 14, 0.96)";
      roundRect(cardX, cardY, cardW, cardH, 18);
      ctx.fill();
      ctx.strokeStyle = isWin ? "#10b981" : "#ef4444";
      ctx.lineWidth = 3;
      roundRect(cardX, cardY, cardW, cardH, 18);
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 34px sans-serif";
      ctx.textAlign = "center";
      const titleText = isWin
        ? (currentLevel.number === 2 ? "Level 2 COMPLETED!" : `Level ${currentLevel.number} Completed!`)
        : "Time's Up!";
      ctx.fillText(titleText, W / 2, cardY + 56);

      if (isWin && currentLevel.number === 2) {
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("CONGRATULATIONS! You mastered the workshop!", W / 2, cardY + 90);
      } else if (!isWin) {
        ctx.fillStyle = "#fca5a5";
        ctx.font = "15px sans-serif";
        ctx.fillText(gameOverReason || "Time ran out before reaching the Finish Line!", W / 2, cardY + 86);
      }

      ctx.fillStyle = isWin ? "#6ee7b7" : "#fca5a5";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`Final Score: ${Math.floor(score)}`, W / 2, cardY + (isWin && currentLevel.number === 2 ? 128 : 114));

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "16px sans-serif";
      if (isWin && currentLevel.number === 2) {
        ctx.fillText(`Completed Combos: ${cleanPasses}  |  Best Streak: ${bestCombo}x`, W / 2, cardY + 160);
        ctx.fillText(`Time: ${elapsedTime.toFixed(1)}s  |  Remaining: ${Math.max(0, timeLeft).toFixed(1)}s`, W / 2, cardY + 188);
      } else if (isWin && currentLevel.number === 3) {
        drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 4, name: "Neon Music Raceway" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else {
        ctx.fillText(`Time: ${elapsedTime.toFixed(1)}s  |  Remaining: ${Math.max(0, timeLeft).toFixed(1)}s`, W / 2, cardY + 138);
      }

      if (isWin && currentLevel.number === 1) {
        drawButton("nextLevel", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 2", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 2, name: "Advanced Soundboard" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else if (isWin && currentLevel.number === 2) {
        drawButton("nextLevel3", W / 2 - 115, cardY + 196, 230, 42, "Continue to Level 3", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 3, name: "Melody Challenge" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 246, 165, 38, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 246, 165, 38, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else if (isWin && currentLevel.number === 3) {
        drawButton("nextLevel4", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 4", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 4, name: "Neon Music Raceway" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else if (isWin && currentLevel.number === 4) {
        drawButton("nextLevel5", W / 2 - 115, cardY + 162, 230, 44, "Continue to Level 5", "#38bdf8", "#082f49", () => {
          currentLevel = { number: 5, name: "Drumbeat Speedway" };
          resetRace();
        });
        drawButton("playAgain", W / 2 - 175, cardY + 216, 165, 40, "Play Again", "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 10, cardY + 216, 165, 40, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      } else {
        const btnY = isWin && currentLevel.number === 2 ? cardY + 220 : cardY + 180;
        const retryLabel = isWin ? "Play Again" : "Retry Level";
        drawButton("playAgain", W / 2 - 185, btnY, 170, 48, retryLabel, "#10b981", "#06281e", () => {
          resetRace();
        });
        drawButton("mainMenu", W / 2 + 15, btnY, 170, 48, "Main Menu", "#94a3b8", "#0f172a", () => {
          currentLevel = { number: 1, name: "Beginner Workshop" };
          gameState = "title";
        });
      }
    }

    function render() {
      uiButtons = [];
      ctx.clearRect(0, 0, W, H);
      drawWorkshopBackground();
      drawRacingTrack();
      drawObstacles();

      // Draw particles
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      drawPlayerVehicle();
      drawHUD();

      if (gameState === "title") {
        drawTitleOverlay();
      } else if (gameState === "howto") {
        drawHowToPlayOverlay();
      } else if (gameState === "paused") {
        drawPauseOverlay();
      } else if (gameState === "finished") {
        drawEndOverlay(true);
      } else if (gameState === "gameover") {
        drawEndOverlay(false);
      }
    }

    let lastTime = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      render();
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  };
