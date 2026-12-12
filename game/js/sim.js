// Apex Circuit 27 — simulation core
(function () {
'use strict';
const D = window.PV_DATA;

// ---- track geometry: Catmull-Rom through control points -> dense centerline
function buildTrack(track) {
  const pts = track.points;
  const n = pts.length;
  const samples = [];
  const SAMPLES_PER_SEG = 24;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < SAMPLES_PER_SEG; j++) {
      const t = j / SAMPLES_PER_SEG, t2 = t * t, t3 = t2 * t;
      samples.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  // cumulative distances
  const cum = [0];
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1], b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[cum.length - 1];
  return { samples, cum, total, count: samples.length, laps: track.laps };
}

const TRACKS = {};
for (const t of D.TRACKS) TRACKS[t.id] = buildTrack(t);

// nearest point on centerline (coarse scan around hint index)
function nearestOnTrack(tr, x, y, hint) {
  const S = tr.samples, N = tr.count;
  let best = -1, bd = 1e18;
  const RANGE = 60;
  for (let k = -RANGE; k <= RANGE; k++) {
    const i = ((hint + k) % N + N) % N;
    const dx = S[i][0] - x, dy = S[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}

function carStats(carId) {
  return D.CARS.find(c => c.id === carId) || D.CARS[0];
}

function newGame() {
  return {
    scene: 'title', t: 0,
    carId: 'ROTOR7', trackId: 'lacost',
    cars: [], lap: 0, raceTime: 0, countdown: 0, finished: false,
    positions: [], message: '', messageT: 0,
  };
}

function startRace(s) {
  const tr = TRACKS[s.trackId];
  const grid = [0, 18, -18, 36]; // lateral grid offsets (px)
  const ids = [s.carId, ...D.RIVALS];
  s.cars = ids.map((id, i) => {
    const st = carStats(id);
    const idx = Math.floor((0.995 - i * 0.004) * tr.count) % tr.count;
    const p = tr.samples[idx];
    // heading = direction of track at idx
    const q = tr.samples[(idx + 2) % tr.count];
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    // perpendicular offset
    const px = -Math.sin(ang), py = Math.cos(ang);
    return {
      id, isPlayer: i === 0, name: st.name, color: st.color,
      mass: st.mass, bhp: st.bhp, top: st.top, drive: st.drive,
      x: p[0] + px * grid[i], y: p[1] + py * grid[i],
      heading: ang, speed: 0, idx, lap: 0, progress: 0, finished: false, finishTime: 0,
      steer: 0,
    };
  });
  s.lap = 1; s.raceTime = 0; s.countdown = 3.2; s.finished = false; s.scene = 'race';
  s.message = '3'; s.messageT = 1;
}

function topSpeedPx(st) { return st.top * D.PX_PER_MPH; }

function stepCar(c, dt, tr, throttle, steerIn, isPlayer) {
  const grip = D.GRIP[c.drive] || 1;
  const maxSpd = topSpeedPx(c);
  // engine: accel scales with bhp/mass; AI uses pace fraction
  let target = maxSpd * (isPlayer ? 1.4 : D.AI_PACE * 1.3 * (0.9 + ((c.id.length * 7) % 10) / 50));
  const power = (c.bhp / c.mass) * 1300; // ~0.1 g per bhp/kg scaled
  if (throttle > 0) {
    c.speed += power * throttle * dt * (1 - Math.min(1, c.speed / target));
  }
  // drag + rolling resistance
  c.speed -= (c.speed * 0.06 + 3) * dt;
  c.speed = Math.max(0, Math.min(c.speed, maxSpd));
  // steering: rate falls at very low speed, scaled by grip
  const steerAuthority = Math.min(1, c.speed / 120) * (isPlayer ? 1 : 0.8) * grip;
  c.heading += steerIn * 2.4 * steerAuthority * dt * (c.speed > 5 ? 1 : 0);
  // move
  c.x += Math.cos(c.heading) * c.speed * dt;
  c.y += Math.sin(c.heading) * c.speed * dt;
  // track constraint: find nearest, compute lateral offset & progress
  const near = nearestOnTrack(tr, c.x, c.y, c.idx);
  c.idx = near.idx;
  const sp = tr.samples[near.idx];
  // direction of travel along track
  const q = tr.samples[(near.idx + 3) % tr.count];
  const tx = q[0] - sp[0], ty = q[1] - sp[1];
  const tl = Math.hypot(tx, ty) || 1;
  const nx = tx / tl, ny = ty / tl;
  // lateral offset = perpendicular distance from centerline
  const vx = c.x - sp[0], vy = c.y - sp[1];
  const lat = Math.abs(vx * ny - vy * nx);
  const offRoad = lat > D.ROAD_HALF;
  if (offRoad) c.speed *= (1 - 1.1 * dt); // grass slowdown
  // progress along track
  c.progress = c.lap * tr.total + cumAt(tr, near.idx);
  // lap counting via wraparound of idx
  const prev = c._prevIdx;
  if (prev !== undefined && prev > tr.count * 0.8 && near.idx < tr.count * 0.2) {
    c.lap += 1;
  }
  c._prevIdx = near.idx;
}

// helper: distance along track up to sample idx
function cumAt(tr, idx) {
  // tr.cum has count+1 entries; cum[i] = dist to sample i
  return tr.cum[idx % tr.cum.length];
}

function update(s, dt, input) {
  if (s.scene === 'title') return;
  s.t += dt;
  if (s.messageT > 0) s.messageT -= dt;
  const tr = TRACKS[s.trackId];

  if (s.countdown > 0) {
    s.countdown -= dt;
    const c = Math.ceil(s.countdown);
    if (c <= 3 && c >= 1 && s.messageT <= 0) { s.message = String(c); s.messageT = 0.9; }
    if (s.countdown <= 0) { s.message = 'GO!'; s.messageT = 1; }
    return;
  }

  s.raceTime += dt;
  const laps = D.TRACKS.find(t => t.id === s.trackId).laps;

  for (const c of s.cars) {
    let throttle = 0, steerIn = 0;
    if (c.isPlayer) {
      if (input) {
        throttle = input.up ? 1 : input.down ? -0.6 : 0;
        steerIn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
      }
    } else {
      aiDrive(c, tr, dt);
      throttle = c._throttle; steerIn = c._steer;
    }
    stepCar(c, dt, tr, throttle, steerIn, !c.isPlayer);
    // finish
    if (!c.finished && c.lap > laps) {
      c.finished = true; c.finishTime = s.raceTime;
      if (c.isPlayer) {
        s.finished = true; s.scene = 'finish';
        s.message = 'FINISH!'; s.messageT = 3;
      }
    }
  }

  // car-car collision (simple separation)
  for (let i = 0; i < s.cars.length; i++) for (let j = i + 1; j < s.cars.length; j++) {
    const a = s.cars[i], b = s.cars[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    if (d < 26 && d > 0) {
      const push = (26 - d) / 2;
      const nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const avg = (a.speed + b.speed) / 2;
      a.speed *= 0.97; b.speed *= 0.97;
      void avg;
    }
  }
}

function aiDrive(c, tr, dt) {
  // steer toward a lookahead point on the racing line, slight lane offset
  const look = 12;
  const targetIdx = (c.idx + look) % tr.count;
  const tp = tr.samples[targetIdx];
  const dx = tp[0] - c.x, dy = tp[1] - c.y;
  const desired = Math.atan2(dy, dx);
  let diff = desired - c.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  c._steer = Math.max(-1, Math.min(1, diff * 2.2));
  // slow for sharp corners: compare headings ahead
  const i2 = (c.idx + 30) % tr.count;
  const p1 = tr.samples[c.idx], p2 = tr.samples[i2];
  const corner = Math.abs(Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) - c.heading);
  const sharp = Math.min(Math.PI, corner);
  const cornerSlow = 1 - Math.min(0.55, sharp * 0.9);
  c._throttle = cornerSlow > 0.15 ? 1 : 0.4;
}

function positions(s) {
  // rank by lap then progress
  return [...s.cars].sort((a, b) => (b.lap - a.lap) || (b.progress - a.progress));
}

function playerPos(s) {
  const order = positions(s);
  return order.findIndex(c => c.isPlayer) + 1;
}

window.PV_SIM = { newGame, startRace, update, positions, playerPos, carStats, TRACKS, buildTrack, topSpeedPx, D };
})();
