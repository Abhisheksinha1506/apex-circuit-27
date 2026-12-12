// Apex Circuit 27 — canvas renderer (top-down circuit view)
(function () {
'use strict';
const D = window.PV_DATA;
const SIM = window.PV_SIM;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 0, zoom: 1 };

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
  ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, W, H);
  const fn = SCREENS[s.scene];
  if (fn) fn(s, W, H);
}

function drawTitle(s, W, H) {
  centerText(W / 2, H / 2 - 60, 'APEX CIRCUIT 27', 54, '#ffd23f', 'bold 54px Georgia,serif');
  centerText(W / 2, H / 2 - 10, '27 cars. Two circuits. No excuses.', 20, '#8aa8c8', '20px Georgia,serif');
  centerText(W / 2, H / 2 + 50, 'Street racing · 27 street machines · LA Coast & London circuits', 16, '#c9d4e0', '16px monospace');
  centerText(W / 2, H / 2 + 110, 'Click or press Enter', 18, '#5fd35f', '18px monospace');
}

function drawCarSel(s, W, H) {
  centerText(W / 2, 40, 'SELECT YOUR MACHINE', 30, '#ffd23f', 'bold 30px Georgia,serif');
  centerText(W / 2, 72, 'Stats from the original CarData.cfg — mass, BHP, top speed, drivetrain', 13, '#8aa8c8', '13px monospace');
  const cols = 5, cw = W / cols, ch = (H - 120) / 5;
  D.CARS.forEach((car, i) => {
    const cx = (i % cols) * cw + cw / 2, cy = 100 + Math.floor(i / cols) * ch + ch / 2;
    const sel = s.carId === car.id;
    ctx.fillStyle = sel ? 'rgba(255,210,63,0.15)' : 'rgba(255,255,255,0.04)';
    roundRect(cx - cw * 0.42, cy - ch * 0.4, cw * 0.84, ch * 0.8, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = sel ? 3 : 1; ctx.stroke();
    // car silhouette
    ctx.fillStyle = car.color;
    roundRect(cx - 34, cy - 16, 68, 30, 6); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(cx - 18, cy - 10, 30, 14, 3); ctx.fill();
    // wheels
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(cx - 22, cy + 16, 7, 0, Math.PI * 2); ctx.arc(cx + 22, cy + 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
    ctx.fillText(car.name, cx, cy + 38);
    ctx.fillStyle = '#8aa8c8'; ctx.font = '11px monospace';
    ctx.fillText(car.bhp + 'hp · ' + car.mass + 'kg', cx, cy + 52);
    ctx.fillStyle = car.drive === '4WD' ? '#5fd35f' : '#7ab8ff';
    ctx.fillText(car.top + 'mph · ' + car.drive, cx, cy + 66);
  });
  centerText(W / 2, H - 40, 'Click a car, then press Enter / NEXT TRACK', 15, '#5fd35f', '15px monospace');
}

function drawTrackSel(s, W, H) {
  centerText(W / 2, 50, 'SELECT CIRCUIT', 30, '#ffd23f', 'bold 30px Georgia,serif');
  const cars = D.TRACKS;
  cars.forEach((t, i) => {
    const cx = W / 2, cy = H / 2 - 60 + i * 110;
    const sel = s.trackId === t.id;
    ctx.fillStyle = sel ? 'rgba(255,210,63,0.15)' : 'rgba(255,255,255,0.05)';
    roundRect(cx - 220, cy - 42, 440, 84, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = sel ? 3 : 1; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(t.name.toUpperCase(), cx, cy - 8);
    ctx.fillStyle = '#8aa8c8'; ctx.font = '14px monospace';
    ctx.fillText(t.type + ' · ' + t.laps + ' LAPS · ' + D.RIVALS.join(' / ') + ' await', cx, cy + 18);
  });
  centerText(W / 2, H - 40, 'Click a track to race · ESC back', 15, '#5fd35f', '15px monospace');
}

function drawRace(s, W, H) {
  const player = s.cars[0];
  // camera follows player
  const z = Math.min(W / 900, H / 700);
  cam.zoom = z;
  cam.x = player.x - W / (2 * z);
  cam.y = player.y - H / (2 * z);

  ctx.save();
  ctx.scale(z, z);
  ctx.translate(-cam.x, -cam.y);

  // grass
  ctx.fillStyle = '#1c3320';
  ctx.fillRect(cam.x - 50, cam.y - 50, W / z + 100, H / z + 100);
  // subtle grass noise
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let i = 0; i < 40; i++) {
    const gx = cam.x + ((i * 733) % (W / z)), gy = cam.y + ((i * 397) % (H / z));
    ctx.fillRect(gx, gy, 30, 30);
  }

  const tr = SIM.TRACKS[s.trackId];
  // road: thick stroke along centerline
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = D.ROAD_HALF * 2;
  ctx.beginPath();
  tr.samples.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath(); ctx.stroke();
  // edge lines
  ctx.strokeStyle = '#c8cdd8'; ctx.lineWidth = 4;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  tr.samples.forEach((p, i) => {
    // offset ±ROAD_HALF-4 along normal
    const q = tr.samples[(i + 1) % tr.count];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const l = Math.hypot(dx, dy) || 1;
    const ox = -dy / l * (D.ROAD_HALF - 5), oy = dx / l * (D.ROAD_HALF - 5);
    const X = p[0] + ox, Y = p[1] + oy;
    i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
  });
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);

  // start/finish line
  const s0 = tr.samples[0], s1 = tr.samples[2];
  const sa = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]);
  ctx.save(); ctx.translate(s0[0], s0[1]); ctx.rotate(sa);
  for (let i = -8; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#111';
    ctx.fillRect(i * 8, -D.ROAD_HALF, 8, D.ROAD_HALF * 2);
  }
  ctx.restore();

  // cars
  for (const c of s.cars) drawCar(c);
  ctx.restore();

  drawRaceHUD(s, W, H);
  if (s.scene === 'finish') drawFinishOverlay(s, W, H);
}

function drawCar(c) {
  ctx.save();
  ctx.translate(c.x, c.y); ctx.rotate(c.heading);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(-16, -8 + 3, 32, 16, 4); ctx.fill();
  // body
  ctx.fillStyle = c.color;
  roundRect(-16, -8, 32, 16, 4); ctx.fill();
  // cabin
  ctx.fillStyle = 'rgba(20,30,45,0.85)';
  roundRect(-6, -5, 12, 10, 2); ctx.fill();
  // stripe
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-16, -1.5, 32, 3);
  // wheels
  ctx.fillStyle = '#111';
  ctx.fillRect(-10, -10, 7, 3); ctx.fillRect(3, -10, 7, 3);
  ctx.fillRect(-10, 7, 7, 3); ctx.fillRect(3, 7, 7, 3);
  ctx.restore();
  // name for player
  if (c.isPlayer) {
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
    ctx.fillText(c.name, c.x, c.y - 22);
  }
}

function drawRaceHUD(s, W, H) {
  const player = s.cars[0];
  const tr = SIM.TRACKS[s.trackId];
  // position + lap + time (top center)
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(W / 2 - 130, 10, 260, 60, 8); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Georgia,serif';
  ctx.fillText('P' + SIM.playerPos(s) + ' / ' + s.cars.length, W / 2, 38);
  ctx.fillStyle = '#fff'; ctx.font = '15px monospace';
  const t = s.raceTime;
  const mm = Math.floor(t / 60), ss = (t % 60).toFixed(2).padStart(5, '0');
  ctx.fillText('LAP ' + Math.min(Math.max(1, player.lap), tr.laps) + '/' + tr.laps + '   ' + mm + ':' + ss, W / 2, 60);

  // speed (bottom right)
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = 'bold 26px monospace';
  ctx.fillText(Math.round(player.speed / D.PX_PER_MPH) + ' mph', W - 24, H - 30);
  ctx.font = '12px monospace'; ctx.fillStyle = '#8aa8c8';
  ctx.fillText(player.name + ' · ' + player.bhp + 'bhp · ' + player.drive, W - 24, H - 12);

  // mini progress bar (bottom left): each car's total progress
  ctx.textAlign = 'left';
  s.cars.forEach((c, i) => {
    const total = tr.laps * tr.total;
    const frac = Math.min(1, (c.lap * tr.total + (c.progress - c.lap * tr.total)) / total);
    const prog = Math.min(1, c.progress / total);
    ctx.fillStyle = c.color;
    ctx.fillRect(20, H - 60 + i * 14, 200 * prog, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '10px monospace';
    ctx.fillText(c.name, 226, H - 52 + i * 14);
  });

  // countdown / messages
  if (s.countdown > 0 || s.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = s.message === 'GO!' ? '#5fd35f' : '#ffd23f';
    ctx.font = 'bold 64px Georgia,serif';
    ctx.fillText(s.messageT > 0 ? s.message : '', W / 2, H / 2 - 40);
  }
  // controls hint
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('W/↑ throttle · S/↓ brake · A/D steer', W / 2, H - 12);
}

function drawFinishOverlay(s, W, H) {
  ctx.fillStyle = 'rgba(5,8,12,0.55)'; ctx.fillRect(0, 0, W, H);
  const order = SIM.positions(s);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 44px Georgia,serif';
  ctx.fillText('FINISH!', W / 2, H / 2 - 110);
  order.forEach((c, i) => {
    ctx.fillStyle = c.isPlayer ? '#ffd23f' : '#fff';
    ctx.font = (c.isPlayer ? 'bold ' : '') + '20px monospace';
    const t = c.finished ? c.finishTime.toFixed(2) + 's' : 'DNF';
    ctx.fillText('P' + (i + 1) + '  ' + c.name + '  ' + t, W / 2, H / 2 - 60 + i * 30);
  });
  ctx.fillStyle = '#5fd35f'; ctx.font = '16px monospace';
  ctx.fillText('Click or press Enter to race again', W / 2, H / 2 + 110);
}

function drawFinish(s, W, H) {
  drawRace(s, W, H);
}

function centerText(x, y, txt, size, color, font) {
  ctx.fillStyle = color; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

window.PV_RENDER = { draw, resize };
})();
