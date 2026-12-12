// Apex Circuit 27 — input shell + game flow
(function () {
'use strict';
const SIM = window.PV_SIM;
const R = window.PV_RENDER;
const s = SIM.newGame();
const canvas = document.getElementById('game');
const input = { up: false, down: false, left: false, right: false };
const keys = {};

const CAR_COLS = 5;
function carAt(cx, cy) {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const cols = CAR_COLS, cw = W / cols, ch = (H - 120) / 5;
  const col = Math.floor(cx / cw), row = Math.floor((cy - 100) / ch);
  if (row < 0 || row > 4 || col < 0 || col > 4) return null;
  const idx = row * cols + col;
  return window.PV_DATA.CARS[idx] || null;
}
function trackAt(cx, cy) {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  for (let i = 0; i < window.PV_DATA.TRACKS.length; i++) {
    const cy0 = H / 2 - 60 + i * 110;
    if (Math.abs(cy - cy0) < 45 && Math.abs(cx - W / 2) < 230) return window.PV_DATA.TRACKS[i];
  }
  return null;
}

canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const cx = e.clientX - r.left, cy = e.clientY - r.top;
  if (s.scene === 'title') { s.scene = 'carsel'; return; }
  if (s.scene === 'carsel') {
    const car = carAt(cx, cy);
    if (car) { s.carId = car.id; s.scene = 'tracksel'; }
    return;
  }
  if (s.scene === 'tracksel') {
    const t = trackAt(cx, cy);
    if (t) { s.trackId = t.id; SIM.startRace(s); }
    return;
  }
  if (s.scene === 'finish') {
    s.scene = 'title';
    const n = SIM.newGame(); Object.assign(s, n);
    return;
  }
});

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.key === ' ') e.preventDefault();
  if (s.scene === 'title' && (e.key === 'Enter' || e.key === ' ')) { s.scene = 'carsel'; return; }
  if (s.scene === 'carsel' && e.key === 'Enter') { s.scene = 'tracksel'; return; }
  if (s.scene === 'tracksel' && e.key === 'Enter') { SIM.startRace(s); return; }
  if (s.scene === 'finish' && (e.key === 'Enter' || e.key === ' ')) {
    const n = SIM.newGame(); Object.assign(s, n); return;
  }
  if (s.scene === 'tracksel' && k === 'escape') { s.scene = 'carsel'; return; }
  if (s.scene === 'carsel' && k === 'escape') { s.scene = 'title'; return; }
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
  input.up = !!(keys['w'] || keys['arrowup']);
  input.down = !!(keys['s'] || keys['arrowdown']);
  input.left = !!(keys['a'] || keys['arrowleft']);
  input.right = !!(keys['d'] || keys['arrowright']);
});

function syncInput() {
  if (s.scene !== 'race' || s.countdown > 0) { input.up = input.down = input.left = input.right = false; return; }
  input.up = !!(keys['w'] || keys['arrowup']);
  input.down = !!(keys['s'] || keys['arrowdown']);
  input.left = !!(keys['a'] || keys['arrowleft']);
  input.right = !!(keys['d'] || keys['arrowright']);
}

let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  syncInput();
  SIM.update(s, dt, input);
  R.draw(s);
  requestAnimationFrame(loop);
}
R.resize();
requestAnimationFrame(loop);

window.__PV__ = { state: s, sim: SIM };
})();
