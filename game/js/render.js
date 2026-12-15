// Apex Circuit 27 — canvas renderer (top-down circuit view).
// Menus: a night-garage title, a car grid with a top-down model of every
// car and stat bars, and circuit cards with a drawn map of each track.
// Race: each circuit is painted once into a cached image — asphalt with
// red-and-white kerbs, a chequered start line, grass, trees and scenery
// (beach, sea and palms for LA Coast; terraces and parks for London) — and
// the camera follows your car over it. Cars are shaded top-down models with
// lights; dust kicks up off the road. The HUD has position, lap, timer, a
// speed dial, a standings list and a minimap. Reads the state and draws it;
// it never changes the rules.
//
// The car grid and track cards sit exactly where game.js looks for clicks.
(function () {
'use strict';
const D = window.PV_DATA;
const SIM = window.PV_SIM;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
const INK = '#0a0e16';
const MAX_RATIO = 2;
const GOLD = '#ffd23f';
const R = D.ROAD_HALF;
const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const look = { last: 0, maps: {}, dust: [] };
const THEME = {
  lacost: { grass: '#5d8f3a', grass2: '#6fa246', scenery: 'coast' },
  london: { grass: '#3f7a3c', grass2: '#4b8a46', scenery: 'city' },
};

/** Kept for game.js; the canvas is sized every frame in draw(). */
function resize() {}

function begin() {
  const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  const pw = Math.max(1, Math.round(cw * ratio)), ph = Math.max(1, Math.round(ch * ratio));
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const v = FX.view, now = performance.now() / 1000;
  v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
  v.t += v.dt; v.calm = calmQuery.matches;
  v.k = ratio; v.x = 0; v.y = 0; v.w = cw; v.h = ch;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  return { v, cw, ch, ratio };
}
const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;

// ---------- cars ----------
function carModel(g, len, body, glow) {
  const w = len * 0.5, h = len / 2;
  g.save();
  FX.box(g, -h + 2, -w / 2 + 4, len, w, w * 0.35); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();          // shadow
  for (const [x, y] of [[-h * 0.55, -w / 2], [h * 0.5, -w / 2], [-h * 0.55, w / 2], [h * 0.5, w / 2]]) { FX.box(g, x - len * 0.1, y - w * 0.12, len * 0.2, w * 0.24, 2); g.fillStyle = '#111'; g.fill(); }
  g.beginPath();
  g.moveTo(h, -w * 0.32); g.quadraticCurveTo(h + 1, 0, h, w * 0.32);
  g.quadraticCurveTo(h * 0.6, w * 0.5, 0, w * 0.48); g.lineTo(-h * 0.85, w * 0.46); g.quadraticCurveTo(-h, w * 0.4, -h, 0);
  g.quadraticCurveTo(-h, -w * 0.4, -h * 0.85, -w * 0.46); g.lineTo(0, -w * 0.48); g.quadraticCurveTo(h * 0.6, -w * 0.5, h, -w * 0.32); g.closePath();
  g.fillStyle = FX.fade(g, 0, -w / 2, 0, w / 2, ['#00000055', body, body, '#00000066']); g.fill();
  g.fillStyle = body; g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
  g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
  g.beginPath(); g.moveTo(h * 0.42, -w * 0.34); g.lineTo(h * 0.12, -w * 0.38); g.lineTo(-h * 0.42, -w * 0.36); g.lineTo(-h * 0.56, 0); g.lineTo(-h * 0.42, w * 0.36); g.lineTo(h * 0.12, w * 0.38); g.lineTo(h * 0.42, w * 0.34); g.closePath();
  g.fillStyle = '#1b2433'; g.fill();                                                                     // cabin
  g.beginPath(); g.moveTo(h * 0.4, -w * 0.3); g.lineTo(h * 0.14, -w * 0.33); g.lineTo(h * 0.14, w * 0.33); g.lineTo(h * 0.4, w * 0.3); g.closePath();
  g.fillStyle = FX.fade(g, h * 0.14, 0, h * 0.4, 0, ['#5d7fa8', '#a9c6e8']); g.fill();                   // windscreen
  FX.box(g, -h * 0.3, -w * 0.3, h * 0.5, w * 0.6, 3); g.fillStyle = body; g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1;   // roof
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-h * 0.95, -1.2, len * 0.95, 2.4);                   // stripe
  for (const s of [-1, 1]) {
    FX.box(g, h - 4, s * w * 0.26 - 2.5, 4, 5, 2); g.fillStyle = '#fffde7'; g.fill();
    FX.box(g, -h, s * w * 0.28 - 2.5, 3, 5, 1.5); g.fillStyle = '#ff1744'; g.fill();
  }
  if (glow) { FX.glow(g, h + len * 0.6, 0, len * 0.7, '#fff8e1', 0.18); }
  g.restore();
}

// ---------- track image (painted once per circuit) ----------
function offset(tr, i, d) {
  const p = tr.samples[i], q = tr.samples[(i + 1) % tr.count];
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
  return [p[0] - dy / l * d, p[1] + dx / l * d];
}
function trackPath(g, tr, d) {
  g.beginPath();
  for (let i = 0; i < tr.count; i++) { const [x, y] = offset(tr, i, d); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath();
}
function nearRoad(tr, x, y, pad) {
  for (let i = 0; i < tr.count; i += 2) if (Math.hypot(tr.samples[i][0] - x, tr.samples[i][1] - y) < R + pad) return true;
  return false;
}
function bounds(tr) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of tr.samples) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}
function trackImage(id) {
  if (look.maps[id]) return look.maps[id];
  const tr = SIM.TRACKS[id], th = THEME[id] || THEME.lacost, b = bounds(tr), M = 500;
  const ox = b.x0 - M, oy = b.y0 - M, w = Math.ceil(b.x1 - b.x0 + M * 2), h = Math.ceil(b.y1 - b.y0 + M * 2);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.translate(-ox, -oy); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = th.grass; g.fillRect(ox, oy, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? th.grass2 : 'rgba(0,0,0,.06)'; g.globalAlpha = 0.5; g.fillRect(ox + FX.rnd(i) * w, oy + FX.rnd(i * 3) * h, 6 + FX.rnd(i * 5) * 20, 3 + FX.rnd(i * 7) * 8); }
  g.globalAlpha = 1;
  if (th.scenery === 'coast') {
    const sea = b.y1 + 260;
    g.fillStyle = '#e9d39b'; g.fillRect(ox, sea - 150, w, 200);
    g.fillStyle = FX.fade(g, 0, sea, 0, oy + h, ['#4fc3f7', '#0277bd']); g.fillRect(ox, sea, w, oy + h - sea);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5;
    for (let x = ox; x < ox + w; x += 60) { g.beginPath(); g.arc(x + 30, sea + 4, 30, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  }
  // scenery off the road
  for (let i = 0; i < 380; i++) {
    const x = ox + FX.rnd(i * 11 + 1) * w, y = oy + FX.rnd(i * 13 + 2) * h;
    if (nearRoad(tr, x, y, 70)) continue;
    if (th.scenery === 'coast' && y > b.y1 + 110) continue;
    if (th.scenery === 'city' && i % 3 === 0) {                                // terraced roofs
      const bw = 70 + FX.rnd(i) * 80, bh = 50 + FX.rnd(i * 2) * 40;
      if (nearRoad(tr, x + bw / 2, y + bh / 2, 60 + Math.max(bw, bh) / 2)) continue;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 8, y + 8, bw, bh);
      g.fillStyle = ['#8d6e63', '#a1887f', '#795548', '#9e9e9e'][i % 4]; g.fillRect(x, y, bw, bh);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x, y, bw, bh / 2);
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, y, bw, bh);
      g.beginPath(); g.moveTo(x, y + bh / 2); g.lineTo(x + bw, y + bh / 2); g.stroke();
      continue;
    }
    const r = 16 + FX.rnd(i * 5) * 18;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + 6, y + 8, r, 0, TAU); g.fill();
    if (th.scenery === 'coast' && i % 2) {                                      // palms seen from above
      g.strokeStyle = '#2e7d32'; g.lineWidth = 7;
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + i; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.3) * r * 0.7, y + Math.sin(a + 0.3) * r * 0.7, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); g.stroke(); }
      g.fillStyle = '#795548'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
    } else {
      g.fillStyle = '#2e5d2a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.fillStyle = '#4c8c3e'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.65, 0, TAU); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    }
  }
  // run-off, kerbs, asphalt
  trackPath(g, tr, 0); g.strokeStyle = '#c9b98f'; g.lineWidth = R * 2 + 60; g.stroke();
  g.strokeStyle = INK; g.lineWidth = R * 2 + 18; g.stroke();
  g.strokeStyle = '#d32f2f'; g.lineWidth = R * 2 + 14; g.stroke();
  g.setLineDash([22, 22]); g.strokeStyle = '#fafafa'; g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#3d424d'; g.lineWidth = R * 2; g.stroke();
  for (let i = 0; i < 2600; i++) { const k = Math.floor(FX.rnd(i * 17) * tr.count), [x, y] = offset(tr, k, (FX.rnd(i * 19) * 2 - 1) * (R - 6)); g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(x, y, 3, 3); }
  for (const d of [-(R - 7), R - 7]) { trackPath(g, tr, d); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.stroke(); }
  trackPath(g, tr, 0); g.setLineDash([26, 30]); g.strokeStyle = 'rgba(255,235,59,.55)'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
  // start line + grid boxes
  const s0 = tr.samples[0], s1 = tr.samples[2], sa = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]);
  g.save(); g.translate(s0[0], s0[1]); g.rotate(sa);
  for (let i = 0; i < 2; i++) for (let j = -R; j < R; j += 9) { g.fillStyle = ((j / 9 + i) & 1) ? '#fff' : '#111'; g.fillRect(i * 9 - 9, j, 9, 9); }
  g.restore();
  return (look.maps[id] = { canvas: c, ox, oy, b });
}

// ---------- menus ----------
function garage(cw, ch, t) {
  ctx.fillStyle = FX.fade(ctx, 0, 0, 0, ch, ['#0a0f1c', '#131c2e', '#0b0f18']); ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = 'rgba(80,140,255,.08)'; ctx.lineWidth = 1;
  for (let x = 0; x < cw; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
  for (let y = 0; y < ch; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
}
function heading(cw, y, text, sub) {
  FX.text(ctx, text, cw / 2, y, { size: Math.min(34, cw / 18), weight: 900, font: FONT, color: GOLD, line: INK, width: 5 });
  if (sub) FX.text(ctx, sub, cw / 2, y + 26, { size: 13, weight: 400, font: FONT, color: '#9fb4cf', fit: cw - 20 });
}
function title(s, cw, ch, t) {
  garage(cw, ch, t);
  ctx.save(); ctx.translate(cw / 2, ch * 0.32);
  for (let i = -1; i <= 1; i++) { FX.glow(ctx, i * cw * 0.22, -ch * 0.1, 160, '#90caf9', 0.12); }
  ctx.fillStyle = '#222a38'; FX.disc(ctx, 0, 40, Math.min(300, cw * 0.3), 60); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,.4)'; ctx.lineWidth = 2; ctx.stroke();
  const spin = FX.view.calm ? -0.3 : t * 0.4;
  ctx.save(); ctx.translate(0, 34); ctx.scale(1, 0.5); ctx.rotate(spin); carModel(ctx, Math.min(220, cw * 0.22), '#e91e63', true); ctx.restore();
  ctx.restore();
  const y = ch * 0.56;
  FX.text(ctx, 'APEX CIRCUIT 27', cw / 2, y, { size: Math.min(64, cw / 11), weight: 900, font: FONT, color: GOLD, line: INK, width: 7 });
  FX.text(ctx, '27 cars. Two circuits. No excuses.', cw / 2, y + 42, { size: 20, weight: 700, font: FONT, color: '#cfd8e3' });
  FX.text(ctx, 'Street racing · 27 street machines · LA Coast & London circuits', cw / 2, y + 74, { size: 15, weight: 400, font: FONT, color: '#9fb4cf', fit: cw - 30 });
  ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click or press Enter', cw / 2, y + 130, { size: 19, weight: 800, font: FONT, color: '#69f0ae' }); ctx.globalAlpha = 1;
  const strip = ['#e91e63', '#00bcd4', '#ffc107', '#3f51b5', '#b71c1c', '#27ae60'];
  strip.forEach((c, i) => { ctx.save(); ctx.translate(cw / 2 + (i - 2.5) * 70, ch - 44); ctx.rotate(-Math.PI / 2); carModel(ctx, 44, c, false); ctx.restore(); });
}
function statBar(x, y, w, f, col) {
  FX.box(ctx, x, y, w, 5, 2.5); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
  FX.box(ctx, x, y, Math.max(5, w * Math.min(1, f)), 5, 2.5); ctx.fillStyle = col; ctx.fill();
}
function carSel(s, cw, ch, t) {
  garage(cw, ch, t);
  heading(cw, 40, 'SELECT YOUR MACHINE', 'Mass · power · top speed · drivetrain');
  const cols = 5, cellW = cw / cols, cellH = (ch - 120) / 5;               // same grid as game.js carAt()
  const maxBhp = Math.max(...D.CARS.map(c => c.bhp)), maxTop = Math.max(...D.CARS.map(c => c.top));
  D.CARS.forEach((car, i) => {
    const cx = (i % cols) * cellW + cellW / 2, cy = 100 + Math.floor(i / cols) * cellH + cellH / 2;
    const sel = s.carId === car.id, bw = cellW * 0.86, bh = cellH * 0.86;
    if (sel) FX.glow(ctx, cx, cy, bw * 0.6, GOLD, 0.25);
    FX.box(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 10); fill(sel ? 'rgba(255,210,63,.16)' : 'rgba(255,255,255,.05)', sel ? 2.5 : 1.5);
    if (sel) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke(); }
    FX.text(ctx, '★'.repeat(car.tier), cx - bw / 2 + 8, cy - bh / 2 + 16, { size: 10, weight: 900, font: FONT, color: '#ffb300', align: 'left' });
    const sz = Math.min(bw * 0.5, bh * 0.9, 80);
    ctx.save(); ctx.translate(cx, cy - bh * 0.12); carModel(ctx, sz, car.color, false); ctx.restore();
    const ty = cy + bh * 0.18, small = bh < 90;
    FX.text(ctx, car.name, cx, ty, { size: Math.min(14, bw / 9), weight: 800, font: FONT, color: '#fff', fit: bw - 10 });
    if (!small) {
      statBar(cx - bw * 0.38, ty + 8, bw * 0.76, car.bhp / maxBhp, '#ff7043');
      statBar(cx - bw * 0.38, ty + 16, bw * 0.76, car.top / maxTop, '#42a5f5');
    }
    FX.text(ctx, `${car.bhp}hp · ${car.top}mph · ${car.drive}`, cx, ty + (small ? 14 : 34), { size: Math.min(11, bw / 13), weight: 400, font: FONT, color: car.drive === '4WD' ? '#69f0ae' : '#9fb4cf', fit: bw - 8 });
  });
  FX.text(ctx, 'Click a car, then press Enter / choose your track', cw / 2, ch - 12, { size: 13, weight: 700, font: FONT, color: '#69f0ae' });
}
function miniTrack(id, x, y, w, h, cars) {
  const tr = SIM.TRACKS[id], b = bounds(tr), sc = Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0));
  const mx = x + (w - (b.x1 - b.x0) * sc) / 2 - b.x0 * sc, my = y + (h - (b.y1 - b.y0) * sc) / 2 - b.y0 * sc;
  ctx.beginPath(); tr.samples.forEach((p, i) => i ? ctx.lineTo(mx + p[0] * sc, my + p[1] * sc) : ctx.moveTo(mx + p[0] * sc, my + p[1] * sc)); ctx.closePath();
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 4; ctx.stroke();
  const p0 = tr.samples[0]; FX.disc(ctx, mx + p0[0] * sc, my + p0[1] * sc, 4); fill('#fff', 1.5);
  if (cars) for (const c of [...cars].reverse()) { FX.disc(ctx, mx + c.x * sc, my + c.y * sc, c.isPlayer ? 5 : 3.5); fill(c.isPlayer ? GOLD : c.color, 1.5); }
}
function trackSel(s, cw, ch, t) {
  garage(cw, ch, t);
  heading(cw, 50, 'SELECT CIRCUIT');
  const car = SIM.carStats(s.carId);
  ctx.save(); ctx.translate(cw / 2, 108); carModel(ctx, 64, car.color, false); ctx.restore();
  FX.text(ctx, car.name, cw / 2, 138, { size: 13, weight: 700, font: FONT, color: '#cfd8e3' });
  D.TRACKS.forEach((tk, i) => {
    const cx = cw / 2, cy = ch / 2 - 60 + i * 110, sel = s.trackId === tk.id;   // same cards as game.js trackAt()
    if (sel) FX.glow(ctx, cx, cy, 240, GOLD, 0.18);
    FX.box(ctx, cx - 225, cy - 44, 450, 88, 14); fill(sel ? 'rgba(255,210,63,.14)' : 'rgba(255,255,255,.06)', 2);
    if (sel) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke(); }
    FX.box(ctx, cx - 215, cy - 36, 110, 72, 8); fill(THEME[tk.id].scenery === 'coast' ? '#2f6f8f' : '#3a5a3a', 1.5);
    miniTrack(tk.id, cx - 210, cy - 32, 100, 64);
    FX.text(ctx, tk.name.toUpperCase(), cx - 90, cy - 6, { size: 24, weight: 900, font: FONT, color: '#fff', align: 'left' });
    FX.text(ctx, `${tk.type} · ${tk.laps} LAPS`, cx - 90, cy + 16, { size: 13, weight: 700, font: FONT, color: GOLD, align: 'left' });
    FX.text(ctx, `${D.RIVALS.join(' / ')} await`, cx - 90, cy + 34, { size: 12, weight: 400, font: FONT, color: '#9fb4cf', align: 'left', fit: 300 });
  });
  FX.text(ctx, 'Click a track to race · ESC back', cw / 2, ch - 30, { size: 14, weight: 700, font: FONT, color: '#69f0ae' });
}

// ---------- race ----------
function dust(s, tr, dt, t) {
  if (!FX.view.calm && s.scene === 'race') for (const c of s.cars) {
    if (c.speed < 60) continue;
    const sp = tr.samples[c.idx], q = tr.samples[(c.idx + 3) % tr.count], tx = q[0] - sp[0], ty = q[1] - sp[1], tl = Math.hypot(tx, ty) || 1;
    const lat = Math.abs((c.x - sp[0]) * ty / tl - (c.y - sp[1]) * tx / tl);
    if (lat > R && Math.random() < 0.6) look.dust.push({ x: c.x - Math.cos(c.heading) * 14, y: c.y - Math.sin(c.heading) * 14, life: 0.7, r: 6 });
  }
  for (const d of look.dust) { d.life -= dt; d.r += dt * 30; }
  look.dust = look.dust.filter(d => d.life > 0).slice(-120);
}
function race(s, cw, ch, t, dt) {
  const tr = SIM.TRACKS[s.trackId], me = s.cars[0], map = trackImage(s.trackId);
  const z = Math.min(cw / 900, ch / 700) * 1.1;
  dust(s, tr, dt, t);
  ctx.save(); ctx.translate(cw / 2, ch / 2); ctx.scale(z, z); ctx.translate(-me.x, -me.y);
  ctx.fillStyle = (THEME[s.trackId] || THEME.lacost).grass; ctx.fillRect(me.x - cw / z, me.y - ch / z, cw * 2 / z, ch * 2 / z);
  ctx.drawImage(map.canvas, map.ox, map.oy);
  for (const d of look.dust) { ctx.globalAlpha = d.life * 0.5; FX.disc(ctx, d.x, d.y, d.r); ctx.fillStyle = '#c9b98f'; ctx.fill(); }
  ctx.globalAlpha = 1;
  const order = [...s.cars].sort((a, b) => a.isPlayer - b.isPlayer);
  for (const c of order) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.heading); carModel(ctx, 34, c.color, false); ctx.restore();
    if (c.isPlayer) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.globalAlpha = 0.6; FX.disc(ctx, c.x, c.y, 26); ctx.stroke(); ctx.globalAlpha = 1;
      FX.text(ctx, c.name, c.x, c.y - 30, { size: 12, weight: 800, font: FONT, color: GOLD, line: INK, width: 3 });
    }
  }
  ctx.restore();
  FX.vignette(ctx, 0.35);
  hud(s, cw, ch, t, tr, me);
  if (s.scene === 'finish') finish(s, cw, ch, t);
}
function dial(x, y, r, mph, t) {
  FX.disc(ctx, x, y, r); fill('rgba(10,14,22,.85)', 2.5);
  const max = 200, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x, y, r - 10, a0, a1); ctx.stroke();
  const f = Math.min(1, mph / max);
  ctx.strokeStyle = f > 0.75 ? '#ff5252' : f > 0.5 ? '#ffb300' : '#69f0ae'; ctx.beginPath(); ctx.arc(x, y, r - 10, a0, a0 + (a1 - a0) * f); ctx.stroke();
  for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 18), y + Math.sin(a) * (r - 18)); ctx.lineTo(x + Math.cos(a) * (r - 22), y + Math.sin(a) * (r - 22)); ctx.stroke(); }
  const na = a0 + (a1 - a0) * f;
  ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 16), y + Math.sin(na) * (r - 16)); ctx.stroke();
  FX.disc(ctx, x, y, 5); fill('#eceff1', 1.5);
  FX.text(ctx, String(mph), x, y + r * 0.45, { size: r * 0.36, weight: 900, font: FONT, color: '#fff' });
  FX.text(ctx, 'MPH', x, y + r * 0.68, { size: 10, weight: 700, font: FONT, color: '#9fb4cf' });
}
function hud(s, cw, ch, t, tr, me) {
  const pos = SIM.playerPos(s), n = s.cars.length, narrow = cw < 640;
  FX.box(ctx, cw / 2 - 150, 10, 300, 62, 14); fill('rgba(10,14,22,.85)', 2);
  FX.text(ctx, `P${pos}`, cw / 2 - 96, 54, { size: 36, weight: 900, font: FONT, color: pos === 1 ? GOLD : '#fff', line: INK, width: 4 });
  FX.text(ctx, `/${n}`, cw / 2 - 58, 54, { size: 16, weight: 700, font: FONT, color: '#9fb4cf' });
  const tm = s.raceTime, mm = Math.floor(tm / 60), ss = (tm % 60).toFixed(2).padStart(5, '0');
  FX.text(ctx, `LAP ${Math.min(Math.max(1, me.lap), tr.laps)}/${tr.laps}`, cw / 2 + 50, 36, { size: 16, weight: 800, font: FONT, color: '#fff' });
  FX.text(ctx, `${mm}:${ss}`, cw / 2 + 50, 60, { size: 18, weight: 700, font: "'Courier New',monospace", color: '#69f0ae' });
  // standings
  const order = SIM.positions(s), lx = 14, ly = narrow ? 84 : 14;
  FX.box(ctx, lx, ly, 160, 18 + order.length * 22, 10); fill('rgba(10,14,22,.8)', 2);
  order.forEach((c, i) => {
    const y = ly + 24 + i * 22;
    FX.text(ctx, String(i + 1), lx + 16, y, { size: 13, weight: 900, font: FONT, color: c.isPlayer ? GOLD : '#9fb4cf' });
    FX.box(ctx, lx + 28, y - 10, 10, 12, 3); fill(c.color, 1.2);
    FX.text(ctx, c.name, lx + 46, y, { size: 13, weight: c.isPlayer ? 800 : 400, font: FONT, color: c.isPlayer ? GOLD : '#e3e8ef', align: 'left', fit: 104 });
  });
  // minimap + speed
  const mw = narrow ? 120 : 190, mh = mw * 0.72, mx = cw - mw - 14, my = narrow ? 84 : 14;
  FX.box(ctx, mx, my, mw, mh, 10); fill('rgba(10,14,22,.8)', 2);
  miniTrack(s.trackId, mx + 8, my + 8, mw - 16, mh - 16, s.cars);
  const r = narrow ? 52 : 66;
  dial(cw - r - 16, ch - r - 30, r, Math.round(me.speed / D.PX_PER_MPH), t);
  FX.text(ctx, `${me.name} · ${me.bhp}bhp · ${me.drive}`, cw - r - 16, ch - 12, { size: 11, weight: 700, font: FONT, color: '#9fb4cf' });
  if (!narrow) FX.text(ctx, 'W/↑ throttle · S/↓ brake · A/D steer', 18, ch - 16, { size: 12, weight: 400, font: FONT, color: 'rgba(255,255,255,.45)', align: 'left' });
  // countdown lights / GO
  if (s.countdown > 0 || (s.messageT > 0 && s.scene === 'race')) {
    const go = s.message === 'GO!';
    if (s.countdown > 0) {
      const lit = 3 - Math.ceil(s.countdown) + 1;
      FX.box(ctx, cw / 2 - 90, ch * 0.3 - 30, 180, 60, 12); fill('#1b1f27', 2.5);
      for (let i = 0; i < 3; i++) { const on = i < lit; if (on) FX.glow(ctx, cw / 2 - 52 + i * 52, ch * 0.3, 26, '#ff1744', 0.7); FX.disc(ctx, cw / 2 - 52 + i * 52, ch * 0.3, 18); fill(on ? '#ff1744' : '#3a0b12', 2); }
    }
    if (s.messageT > 0) {
      ctx.globalAlpha = Math.min(1, s.messageT * 1.5);
      FX.text(ctx, s.message, cw / 2, ch * 0.46, { size: go ? 96 : 72, weight: 900, font: FONT, color: go ? '#69f0ae' : GOLD, line: INK, width: 8 });
      ctx.globalAlpha = 1;
    }
  }
}
function finish(s, cw, ch, t) {
  ctx.fillStyle = 'rgba(5,8,12,.55)'; ctx.fillRect(0, 0, cw, ch);
  const order = SIM.positions(s), w = Math.min(520, cw - 24), h = 130 + order.length * 40, x = cw / 2 - w / 2, y = ch / 2 - h / 2;
  FX.box(ctx, x, y, w, h, 18); fill('rgba(12,16,26,.94)', 3);
  for (let i = 0; i < w / 14; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(x + 18 + i * 14 - 4, y + 10, 14, 7); ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(x + 18 + i * 14 - 4, y + 17, 14, 7); if (x + 18 + i * 14 + 24 > x + w - 18) break; }
  FX.text(ctx, 'FINISH!', cw / 2, y + 68, { size: 44, weight: 900, font: FONT, color: GOLD, line: INK, width: 6 });
  order.forEach((c, i) => {
    const ry = y + 92 + i * 40;
    FX.box(ctx, x + 20, ry, w - 40, 32, 8); fill(c.isPlayer ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.05)', 1.5);
    FX.text(ctx, `P${i + 1}`, x + 46, ry + 22, { size: 17, weight: 900, font: FONT, color: ['#ffd54f', '#cfd8dc', '#d7a26a', '#90a4ae'][i] || '#fff' });
    ctx.save(); ctx.translate(x + 90, ry + 16); carModel(ctx, 30, c.color, false); ctx.restore();
    FX.text(ctx, c.name, x + 116, ry + 22, { size: 16, weight: c.isPlayer ? 800 : 400, font: FONT, color: c.isPlayer ? GOLD : '#fff', align: 'left' });
    FX.text(ctx, c.finished ? c.finishTime.toFixed(2) + 's' : 'DNF', x + w - 34, ry + 22, { size: 16, weight: 700, font: "'Courier New',monospace", color: '#e3e8ef', align: 'right' });
  });
  ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click or press Enter to race again', cw / 2, y + h - 14, { size: 15, weight: 800, font: FONT, color: '#69f0ae' }); ctx.globalAlpha = 1;
}

function draw(s) {
  const { v, cw, ch } = begin(), t = v.t;
  if (s.scene === 'title') title(s, cw, ch, t);
  else if (s.scene === 'carsel') carSel(s, cw, ch, t);
  else if (s.scene === 'tracksel') trackSel(s, cw, ch, t);
  else if (s.scene === 'race' || s.scene === 'finish') race(s, cw, ch, t, v.dt);
}

window.PV_RENDER = { draw, resize };
})();
