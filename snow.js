let snowCanvas = null;
let snowCtx = null;
let snowFlakes = [];
let snowAnimId = null;
let snowW = 0;
let snowH = 0;

function isSnowEnabled() {
  if (!state || !state.settings) return true;
  return state.settings.snow !== false;
}

function toggleSnow() {
  if (!state.settings) state.settings = {};
  state.settings.snow = !isSnowEnabled();
  const sw = document.getElementById('sw-snow');
  if (sw) sw.classList.toggle('on', state.settings.snow);
  haptic('light');
  saveAndRender();
  syncSnow();
  showToast(state.settings.snow ? 'Снег включён ❄️' : 'Снег отключён');
}

function ensureSnowCanvas() {
  if (snowCanvas) return;
  snowCanvas = document.createElement('canvas');
  snowCanvas.id = 'snow-canvas';
  snowCanvas.setAttribute('aria-hidden', 'true');
  Object.assign(snowCanvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '40'
  });
  document.body.appendChild(snowCanvas);
  snowCtx = snowCanvas.getContext('2d');
  resizeSnowCanvas();
  window.addEventListener('resize', resizeSnowCanvas);
}

function resizeSnowCanvas() {
  if (!snowCanvas || !snowCtx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  snowW = window.innerWidth;
  snowH = window.innerHeight;
  snowCanvas.width = Math.floor(snowW * dpr);
  snowCanvas.height = Math.floor(snowH * dpr);
  snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createFlake(randomY) {
  return {
    x: Math.random() * (snowW || window.innerWidth),
    y: randomY ? Math.random() * (snowH || window.innerHeight) : -10,
    r: 1.1 + Math.random() * 2.1,
    vy: 0.35 + Math.random() * 0.65,
    vx: (Math.random() - 0.5) * 0.25,
    phase: Math.random() * Math.PI * 2,
    freq: 0.008 + Math.random() * 0.012,
    alpha: 0.20 + Math.random() * 0.28
  };
}

function initSnowFlakes() {
  const count = 34;
  snowFlakes = [];
  for (let i = 0; i < count; i++) {
    snowFlakes.push(createFlake(true));
  }
}

function drawSnowFrame() {
  if (!isSnowEnabled()) {
    snowAnimId = null;
    return;
  }
  if (document.hidden) {
    snowAnimId = requestAnimationFrame(drawSnowFrame);
    return;
  }
  if (!snowCtx) return;

  snowCtx.clearRect(0, 0, snowW, snowH);
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';

  for (let i = 0; i < snowFlakes.length; i++) {
    const f = snowFlakes[i];
    f.phase += f.freq;
    f.y += f.vy;
    f.x += f.vx + Math.sin(f.phase) * 0.28;

    if (f.y > snowH + 8) {
      snowFlakes[i] = createFlake(false);
      continue;
    }
    if (f.x > snowW + 8) f.x = -8;
    if (f.x < -8) f.x = snowW + 8;

    snowCtx.beginPath();
    snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    snowCtx.fillStyle = isLight
      ? `rgba(130, 160, 205, ${(f.alpha + 0.08).toFixed(2)})`
      : `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
    snowCtx.fill();
  }

  snowAnimId = requestAnimationFrame(drawSnowFrame);
}

function syncSnow() {
  const sw = document.getElementById('sw-snow');
  if (sw) sw.classList.toggle('on', isSnowEnabled());

  if (!isSnowEnabled()) {
    if (snowAnimId) {
      cancelAnimationFrame(snowAnimId);
      snowAnimId = null;
    }
    if (snowCtx && snowCanvas) {
      snowCtx.clearRect(0, 0, snowW, snowH);
      snowCanvas.style.display = 'none';
    }
    return;
  }

  ensureSnowCanvas();
  snowCanvas.style.display = 'block';
  if (!snowFlakes.length) initSnowFlakes();
  if (!snowAnimId) {
    snowAnimId = requestAnimationFrame(drawSnowFrame);
  }
}

if (document.body) {
  syncSnow();
}