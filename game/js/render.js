// Apex Circuit 27 — canvas renderer (top-down circuit view)
// Upgraded look: dusk skyline title, garage car select, track map
// preview, mow-striped grass, curbed asphalt with start gantry,
// detailed cars with headlights/shadows, polished HUD.
(function () {
'use strict';
const D = window.PV_DATA;
const SIM = window.PV_SIM;
const FX = window.FX;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 0, zoom: 1 };
let T = 0;

function resize() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}
window.addEventListener('resize', resize);

const SCREENS = {
  title: drawTitle, carsel: drawCarSel, tracksel: drawTrackSel,
  race: drawRace, finish: drawFinish,
};

function draw(s) {
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  T += 1 / 60;
  const fn = SCREENS[s.scene];
  if (fn) fn(s, W, H);
}

// ---------- helpers ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function centerText(x, y, txt, size, color, font, align) {
  ctx.fillStyle = color; ctx.font = font || `bold ${size}px Georgia,serif`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y);
}
// top-down car sprite, nose = +x
function carSprite(x, y, heading, color, scale, opts) {
  opts = opts || {};
  ctx.save();
  ctx.translate(x, y); ctx.rotate(heading); ctx.scale(scale || 1, scale || 1);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(-17, -9 + 3, 34, 18, 5); ctx.fill();
  // wheels
  ctx.fillStyle = '#0d0d12';
  ctx.fillRect(-11, -11, 7, 4); ctx.fillRect(4, -11, 7, 4);
  ctx.fillRect(-11, 7, 7, 4); ctx.fillRect(4, 7, 7, 4);
  // body
  const g = ctx.createLinearGradient(0, -9, 0, 9);
  g.addColorStop(0, shade(color, 30)); g.addColorStop(0.5, color); g.addColorStop(1, shade(color, -30));
  ctx.fillStyle = g;
  roundRect(-17, -9, 34, 18, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  // hood + trunk shading
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-14, -8, 10, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(8, -8, 7, 3); ctx.fillRect(8, 5, 7, 3);
  // cabin
  const cg = ctx.createLinearGradient(-4, 0, 10, 0);
  cg.addColorStop(0, '#1c2838'); cg.addColorStop(1, '#3a4a5c');
  ctx.fillStyle = cg;
  roundRect(-4, -6, 13, 12, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  // windshield highlight
  ctx.fillStyle = 'rgba(140,200,255,0.35)'; ctx.fillRect(3, -5, 3, 10);
  // stripe
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-17, -1.5, 34, 3);
  // headlights / taillights
  if (opts.lights !== false) {
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath(); ctx.arc(16, -5, 1.8, 0, 7); ctx.arc(16, 5, 1.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(-16, -5, 1.5, 0, 7); ctx.arc(-16, 5, 1.5, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function panel(x, y, w, h, r, fill, border) {
  roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke(); }
}
function statBar(x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = color; roundRect(x, y, Math.max(h, w * frac), h, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; roundRect(x, y, w, h, 3); ctx.stroke();
}
// checkered strip
function checkers(x, y, w, h, cell) {
  for (let i = 0; i < w / cell; i++) for (let j = 0; j < h / cell; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#111' : '#eee';
    ctx.fillRect(x + i * cell, y + j * cell, cell, cell);
  }
}

// ---------- title ----------
function drawTitle(s, W, H) {
  // dusk sky
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1033'); g.addColorStop(0.45, '#7a2d5b'); g.addColorStop(0.75, '#e0643c'); g.addColorStop(1, '#f7b267');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun
  const sg = ctx.createRadialGradient(W * 0.72, H * 0.62, 10, W * 0.72, H * 0.62, 160);
  sg.addColorStop(0, 'rgba(255,220,150,0.95)'); sg.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.62, 160, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.62, 52, 0, 7); ctx.fill();
  // skyline silhouettes
  ctx.fillStyle = '#241a33';
  for (let i = 0; i < 14; i++) {
    const bw = 40 + (i * 37) % 50, bh = 60 + (i * 53) % 110;
    const bx = i * (W / 13) - 20;
    ctx.fillRect(bx, H * 0.72 - bh, bw, bh + H * 0.3);
    ctx.fillStyle = 'rgba(255,200,120,0.5)';
    for (let w = 0; w < 3; w++) for (let h2 = 0; h2 < 4; h2++)
      if ((i + w + h2) % 3 === 0) ctx.fillRect(bx + 8 + w * 12, H * 0.72 - bh + 10 + h2 * 20, 5, 7);
    ctx.fillStyle = '#241a33';
  }
  // road with center dashes
  const ry = H * 0.78;
  ctx.fillStyle = '#1f1f26'; ctx.fillRect(0, ry, W, H - ry);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let x = 0; x < W; x += 60) ctx.fillRect(x + ((T * 300) % 60), ry + (H - ry) / 2 - 2, 30, 4);
  // speed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const ly = 40 + i * 30 + Math.sin(T * 3 + i) * 8;
    ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W * (0.3 + (i % 3) * 0.2), ly); ctx.stroke();
  }
  // title
  centerText(W / 2, H * 0.24, 'APEX CIRCUIT 27', 64, '#ffd23f', 'bold 64px Georgia,serif');
  centerText(W / 2, H * 0.24 + 46, '27 cars. Two circuits. No excuses.', 22, '#f0d9b8', 'italic 22px Georgia,serif');
  centerText(W / 2, H * 0.52, 'Street racing · LA Coast & London circuits', 16, '#e8d5b5', '16px monospace');
  // pulsing prompt
  const pulse = 0.6 + 0.4 * Math.sin(T * 4);
  centerText(W / 2, H * 0.62, 'Click or press Enter', 20, `rgba(95,211,95,${pulse})`, 'bold 20px monospace');
}

// ---------- car select ----------
function drawCarSel(s, W, H) {
  // garage backdrop
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101820'); g.addColorStop(1, '#1a2530');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // floor sheen
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(0, H * 0.7, W, H * 0.3);
  // hanging lamps
  for (let i = 0; i < 5; i++) {
    const lx = W * (0.12 + i * 0.19);
    FX.glow(ctx, lx, 60, 60, '#ffd54f', 0.12);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 52); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(lx, 56, 6, 0, 7); ctx.fill();
  }
  centerText(W / 2, 34, 'SELECT YOUR MACHINE', 34, '#ffd23f', 'bold 34px Georgia,serif');
  centerText(W / 2, 66, 'Stats from the original CarData.cfg — mass, BHP, top speed, drivetrain', 13, '#8aa8c8', '13px monospace');

  const cols = 5, cw = W / cols, ch = (H - 130) / 5;
  const maxBhp = Math.max(...D.CARS.map(c => c.bhp));
  D.CARS.forEach((car, i) => {
    const cx = (i % cols) * cw + cw / 2, cy = 96 + Math.floor(i / cols) * ch + ch / 2;
    const sel = s.carId === car.id;
    // card
    panel(cx - cw * 0.42, cy - ch * 0.42, cw * 0.84, ch * 0.84, 10,
      sel ? 'rgba(255,210,63,0.14)' : 'rgba(255,255,255,0.045)',
      sel ? '#ffd23f' : 'rgba(255,255,255,0.14)');
    if (sel) { ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18; roundRect(cx - cw * 0.42, cy - ch * 0.42, cw * 0.84, ch * 0.84, 10); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    // car sprite preview (side-ish top-down)
    ctx.save(); ctx.translate(cx, cy - ch * 0.18);
    carSprite(0, 0, -Math.PI / 2, car.color, 0.9);
    ctx.restore();
    // name + stats
    centerText(cx, cy + ch * 0.08, car.name, 14, '#fff', 'bold 14px monospace');
    centerText(cx, cy + ch * 0.16, `${car.bhp}hp · ${car.mass}kg · ${car.top}mph`, 10, '#8aa8c8', '10px monospace');
    // stat bars
    const bw = cw * 0.6, bx = cx - bw / 2;
    statBar(bx, cy + ch * 0.22, bw, 4, car.bhp / maxBhp, '#ff7043');
    statBar(bx, cy + ch * 0.27, bw, 4, car.top / 190, '#42a5f5');
    centerText(cx, cy + ch * 0.36, car.drive, 9, car.drive === '4WD' ? '#66bb6a' : '#90caf9', 'bold 9px monospace');
    // tier pips
    for (let t = 0; t < car.tier; t++) {
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx - (car.tier - 1) * 5 + t * 10, cy - ch * 0.38, 3, 0, 7); ctx.fill();
    }
  });
  centerText(W / 2, H - 34, 'Click a car, then press Enter / NEXT TRACK', 15, '#5fd35f', 'bold 15px monospace');
}

// ---------- track select ----------
function drawTrackSel(s, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d1b2a'); g.addColorStop(1, '#14263a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  centerText(W / 2, 44, 'SELECT CIRCUIT', 34, '#ffd23f', 'bold 34px Georgia,serif');
  centerText(W / 2, 74, 'Two laps · rival field: ' + D.RIVALS.join(' / '), 14, '#8aa8c8', '14px monospace');

  D.TRACKS.forEach((t, i) => {
    const cx = W / 2, cy = H / 2 - 90 + i * 170;
    const sel = s.trackId === t.id;
    panel(cx - 330, cy - 70, 660, 140, 14,
      sel ? 'rgba(255,210,63,0.13)' : 'rgba(255,255,255,0.05)',
      sel ? '#ffd23f' : 'rgba(255,255,255,0.18)');
    // mini map preview
    const mx = cx - 280, my = cy - 50, mw = 220, mh = 100;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(mx, my, mw, mh, 8); ctx.fill();
    // normalize track points into preview box
    const xs = t.points.map(p => p[0]), ys = t.points.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const sc = Math.min((mw - 24) / (maxX - minX), (mh - 24) / (maxY - minY));
    const ox = mx + mw / 2 - (minX + maxX) / 2 * sc, oy = my + mh / 2 - (minY + maxY) / 2 * sc;
    ctx.strokeStyle = sel ? '#ffd23f' : '#90a4ae'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    t.points.forEach((p, j) => { const X = p[0] * sc + ox, Y = p[1] * sc + oy; j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    // start marker
    const p0 = t.points[0];
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p0[0] * sc + ox, p0[1] * sc + oy, 4, 0, 7); ctx.fill();
    // info
    centerText(cx + 60, cy - 22, t.name.toUpperCase(), 26, '#fff', 'bold 26px Georgia,serif');
    centerText(cx + 60, cy + 8, `${t.type} · ${t.laps} LAPS`, 14, '#ffd23f', 'bold 14px monospace');
    centerText(cx + 60, cy + 32, `${t.points.length} corners · ${D.RIVALS.join(' / ')} await`, 12, '#8aa8c8', '12px monospace');
    centerText(cx + 60, cy + 54, sel ? 'READY — press Enter to race' : 'click to select', 13, sel ? '#5fd35f' : '#78909c', '13px monospace');
  });
  centerText(W / 2, H - 34, 'Click a track to race · ESC back', 15, '#5fd35f', 'bold 15px monospace');
}

// ---------- race ----------
function drawRace(s, W, H) {
  const player = s.cars[0];
  // camera follows player
  const z = Math.min(W / 1000, H / 720);
  cam.zoom = z;
  cam.x = player.x - W / (2 * z);
  cam.y = player.y - H / (2 * z);

  ctx.save();
  ctx.scale(z, z);
  ctx.translate(-cam.x, -cam.y);

  const vw = W / z, vh = H / z;

  // grass base with mow stripes
  ctx.fillStyle = '#22401f';
  ctx.fillRect(cam.x - 50, cam.y - 50, vw + 100, vh + 100);
  ctx.save();
  ctx.beginPath(); ctx.rect(cam.x - 50, cam.y - 50, vw + 100, vh + 100); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  const stripeW = 160;
  for (let x = Math.floor((cam.x - 50) / stripeW) * stripeW; x < cam.x + vw + 50; x += stripeW * 2)
    ctx.fillRect(x, cam.y - 50, stripeW, vh + 100);
  // scattered trees & tyre stacks (deterministic)
  for (let i = 0; i < 40; i++) {
    const tx = (i * 613 + 97) % 2400 - 200, ty = (i * 449 + 211) % 2400 - 200;
    if (tx < cam.x - 40 || tx > cam.x + vw + 40 || ty < cam.y - 40 || ty > cam.y + vh + 40) continue;
    if (i % 3 === 0) {
      // tyre stack
      ctx.fillStyle = '#1a1a1e';
      ctx.beginPath(); ctx.arc(tx, ty, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#2c2c33'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#15151a'; ctx.beginPath(); ctx.arc(tx, ty, 3, 0, 7); ctx.fill();
    } else {
      // tree
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(tx + 4, ty + 8, 14, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3e2723'; ctx.fillRect(tx - 3, ty, 6, 12);
      const tg = ctx.createRadialGradient(tx - 4, ty - 12, 2, tx, ty - 8, 16);
      tg.addColorStop(0, '#4c8a3f'); tg.addColorStop(1, '#2d5a27');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(tx, ty - 10, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#5da34a';
      ctx.beginPath(); ctx.arc(tx - 5, ty - 14, 7, 0, 7); ctx.fill();
    }
  }
  ctx.restore();

  const tr = SIM.TRACKS[s.trackId];
  const pts = tr.samples;
  const RH = D.ROAD_HALF;

  // kerb shadow / runoff
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = RH * 2 + 14;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();

  // asphalt
  const ag = ctx.createLinearGradient(cam.x, cam.y, cam.x + 400, cam.y + 400);
  ag.addColorStop(0, '#3d4149'); ag.addColorStop(1, '#33373f');
  ctx.strokeStyle = ag; ctx.lineWidth = RH * 2;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();

  // asphalt texture speckle along road (cheap: dashed noise)
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = RH * 2 - 8;
  ctx.setLineDash([26, 40]);
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);

  // curbs: red/white alternating segments both edges
  for (const side of [-1, 1]) {
    const off = side * (RH - 3);
    // build offset polyline points
    const curbPts = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const l = Math.hypot(dx, dy) || 1;
      curbPts.push([p[0] - dy / l * off, p[1] + dx / l * off]);
    }
    for (let i = 0; i < curbPts.length; i += 2) {
      const a = curbPts[i], b = curbPts[(i + 1) % curbPts.length];
      ctx.strokeStyle = (i / 2) % 2 ? '#d32f2f' : '#eceff1';
      ctx.lineWidth = 7; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
  // edge lines
  for (const side of [-1, 1]) {
    const off = side * (RH - 8);
    ctx.strokeStyle = '#e8ecf1'; ctx.lineWidth = 3;
    ctx.setLineDash([22, 18]);
    ctx.beginPath();
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const l = Math.hypot(dx, dy) || 1;
      const X = p[0] - dy / l * off, Y = p[1] + dx / l * off;
      i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
    });
    ctx.closePath(); ctx.stroke();
  }
  ctx.setLineDash([]);

  // start/finish: checkered band + gantry
  const s0 = pts[0], s1 = pts[2];
  const sa = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]);
  ctx.save(); ctx.translate(s0[0], s0[1]); ctx.rotate(sa);
  // checkered strip across road
  ctx.save(); ctx.beginPath(); ctx.rect(-6, -RH, 12, RH * 2); ctx.clip();
  checkers(-6, -RH, 12, RH * 2, 6);
  ctx.restore();
  // gantry posts
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -RH - 8); ctx.lineTo(0, -RH + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, RH - 2); ctx.lineTo(0, RH + 8); ctx.stroke();
  // banner
  ctx.fillStyle = '#ffd23f'; roundRect(-46, -RH - 26, 92, 20, 4); ctx.fill();
  ctx.fillStyle = '#111'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
  ctx.fillText('START', 0, -RH - 11);
  ctx.restore();

  // cars (sorted so player draws last/on top)
  const ordered = [...s.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const c of ordered) {
    carSprite(c.x, c.y, c.heading, c.color, 1, { lights: true });
    if (c.isPlayer) {
      ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
      ctx.strokeText(c.name, c.x, c.y - 24);
      ctx.fillText(c.name, c.x, c.y - 24);
      // position arrow
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(c.x, c.y - 32); ctx.lineTo(c.x - 5, c.y - 40); ctx.lineTo(c.x + 5, c.y - 40); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  drawRaceHUD(s, W, H);
  if (s.scene === 'finish') drawFinishOverlay(s, W, H);
}

function drawCar(c) { carSprite(c.x, c.y, c.heading, c.color, 1); }

function drawRaceHUD(s, W, H) {
  const player = s.cars[0];
  const tr = SIM.TRACKS[s.trackId];
  // position + lap + time panel
  panel(W / 2 - 150, 12, 300, 62, 10, 'rgba(8,12,18,0.72)', 'rgba(255,210,63,0.4)');
  ctx.textAlign = 'center';
  centerText(W / 2, 36, 'P' + SIM.playerPos(s) + ' / ' + s.cars.length, 26, '#ffd23f', 'bold 26px Georgia,serif');
  const t = s.raceTime;
  const mm = Math.floor(t / 60), ss = (t % 60).toFixed(2).padStart(5, '0');
  centerText(W / 2, 60, 'LAP ' + Math.min(Math.max(1, player.lap), tr.laps) + '/' + tr.laps + '   ' + mm + ':' + ss, 14, '#fff', '14px monospace');

  // speed (bottom right)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px monospace';
  ctx.fillText(Math.round(player.speed / D.PX_PER_MPH) + ' mph', W - 26, H - 34);
  ctx.font = '12px monospace'; ctx.fillStyle = '#8aa8c8';
  ctx.fillText(player.name + ' · ' + player.bhp + 'bhp · ' + player.drive, W - 26, H - 14);

  // progress bars (bottom left)
  ctx.textAlign = 'left';
  const total = tr.laps * tr.total;
  s.cars.forEach((c, i) => {
    const prog = Math.min(1, c.progress / total);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(18, H - 64 + i * 15, 210, 9, 4); ctx.fill();
    ctx.fillStyle = c.color; roundRect(18, H - 64 + i * 15, Math.max(9, 210 * prog), 9, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; roundRect(18, H - 64 + i * 15, 210, 9, 4); ctx.stroke();
    ctx.fillStyle = c.isPlayer ? '#ffd23f' : '#cfd8e3'; ctx.font = '10px monospace';
    ctx.fillText(c.name, 234, H - 56 + i * 15);
  });

  // countdown / messages
  if (s.countdown > 0 || s.messageT > 0) {
    ctx.textAlign = 'center';
    const msg = s.messageT > 0 ? s.message : '';
    if (msg) {
      const col = s.message === 'GO!' ? '#5fd35f' : '#ffd23f';
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 24;
      centerText(W / 2, H / 2 - 50, msg, 72, col, 'bold 72px Georgia,serif');
      ctx.restore();
    } else {
      centerText(W / 2, H / 2 - 50, String(Math.ceil(s.countdown)), 90, '#ffd23f', 'bold 90px Georgia,serif');
    }
  }
  // controls hint
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('W/↑ throttle · S/↓ brake · A/D steer', W / 2, H - 10);
}

function drawFinishOverlay(s, W, H) {
  ctx.fillStyle = 'rgba(5,8,12,0.6)'; ctx.fillRect(0, 0, W, H);
  const order = SIM.positions(s);
  panel(W / 2 - 240, H / 2 - 160, 480, 340, 16, 'rgba(10,16,26,0.92)', '#ffd23f');
  centerText(W / 2, H / 2 - 128, 'FINISH!', 46, '#ffd23f', 'bold 46px Georgia,serif');
  // checkered strip
  checkers(W / 2 - 200, H / 2 - 112, 400, 10, 10);
  order.forEach((c, i) => {
    ctx.fillStyle = c.isPlayer ? '#ffd23f' : '#fff';
    ctx.font = (c.isPlayer ? 'bold ' : '') + '20px monospace';
    const t = c.finished ? c.finishTime.toFixed(2) + 's' : 'DNF';
    ctx.textAlign = 'center';
    ctx.fillText('P' + (i + 1) + '  ' + c.name + '  ' + t, W / 2, H / 2 - 70 + i * 30);
  });
  centerText(W / 2, H / 2 + 130, 'Click or press Enter to race again', 16, '#5fd35f', 'bold 16px monospace');
}

function drawFinish(s, W, H) {
  drawRace(s, W, H);
}

window.PV_RENDER = { draw, resize };
})();
