// Apex Circuit 27 — headless smoke test
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Math, window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const SIM = ctx.window.PV_SIM, D = SIM.D;

let pass = 0, fail = 0;
function ok(c, n) { if (c) { pass++; console.log('  ok', n); } else { fail++; console.log('  FAIL', n); } }
function step(s, sec, input) {
  const dt = 1 / 60;
  for (let t = 0; t < sec; t += dt) SIM.update(s, dt, input || {});
}

// 1. data integrity — real car stats
ok(D.CARS.length === 27, '27 cars in roster');
ok(D.CARS.every(c => c.mass > 0 && c.bhp > 0 && c.top > 0), 'all cars have mass/bhp/top');
ok(D.TRACKS.length === 2, '2 tracks (LA Coast, London)');
ok(SIM.TRACKS.lacost.total > 3000, 'track has real length: ' + Math.floor(SIM.TRACKS.lacost.total));

// 2. new game flow
const s = SIM.newGame();
ok(s.scene === 'title' && s.carId === 'ROTOR7', 'defaults to ROTOR 7 on LA Coast');
SIM.startRace(s);
ok(s.scene === 'race' && s.cars.length === 4, 'race starts with player + 3 rivals');
ok(s.countdown > 0, 'countdown active');

// 3. countdown gates input
const sp0 = s.cars[0].speed;
step(s, 1, { up: true });
ok(s.cars[0].speed === sp0, 'no movement during countdown');
step(s, 3, { up: true }); // finish countdown + 1s racing
ok(s.countdown <= 0, 'countdown finished');
ok(s.cars[0].speed > 0, 'car accelerates after GO');

// 4. player physics: throttle, top speed cap, steering
step(s, 10, { up: true });
const st = SIM.carStats('ROTOR7');
const maxSpd = SIM.topSpeedPx(st);
ok(s.cars[0].speed <= maxSpd + 1, 'speed capped near top: ' + Math.round(s.cars[0].speed) + '/' + Math.round(maxSpd));
const x0 = s.cars[0].x, y0 = s.cars[0].y, h0 = s.cars[0].heading;
step(s, 1, { up: true, left: true });
ok(s.cars[0].heading !== h0 || s.cars[0].x !== x0, 'steering changes heading/position');

// 5. off-track slowdown
const p = s.cars[0];
p.x += 500; p.y += 500; // teleport far off road
const spdBefore = p.speed;
step(s, 0.5, {});
ok(p.speed < spdBefore, 'off-track slows car');

// 6. AI rivals move on their own
step(s, 3, {});
ok(s.cars.slice(1).every(c => c.progress > 0 || c.lap > 0), 'AI rivals make progress');

// 7. full race — bot drives racing line to finish
const s2 = SIM.newGame(); s2.carId = 'KITE5'; s2.trackId = 'london'; SIM.startRace(s2);
let guard = 0;
while (s2.scene === 'race' && guard++ < 60 * 300) {
  // player bot: steer toward lookahead on centerline, full throttle
  const tr = SIM.TRACKS[s2.trackId];
  const c = s2.cars[0];
  const li = (c.idx + 16) % tr.count;
  const tp = tr.samples[li];
  const desired = Math.atan2(tp[1] - c.y, tp[0] - c.x);
  let diff = desired - c.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  SIM.update(s2, 1 / 60, {
    up: Math.abs(diff) < 1.2,
    left: diff < -0.15, right: diff > 0.15,
  });
}
ok(s2.scene === 'finish', 'bot completes the race -> finish (t=' + (guard / 60).toFixed(0) + 's)');
ok(s2.cars[0].finished && s2.cars[0].finishTime > 0, 'player finish time recorded');
ok(s2.cars.every(c => c.finished || c.lap >= 3), 'all cars finished or on final lap');
const pos = SIM.playerPos(s2);
ok(pos >= 1 && pos <= 4, 'player position: P' + pos);

// 8. different car stats differ
const slow = SIM.carStats('Cello 2'), fast = SIM.carStats('ADDER');
ok(fast.top > slow.top && fast.bhp > slow.bhp, 'Adder outclasses Cello 2 (real stats)');

// 9. restart
const s3 = SIM.newGame(); Object.assign(s3, s2); SIM.startRace(s3);
ok(s3.scene === 'race' && s3.cars[0].speed === 0 && s3.raceTime === 0, 'restart resets race');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
