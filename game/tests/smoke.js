// Moonbound Rivals — headless smoke test
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Math, window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const SIM = ctx.window.SM_SIM, D = SIM.D;

let pass = 0, fail = 0;
function ok(c, n) { if (c) { pass++; console.log('  ok', n); } else { fail++; console.log('  FAIL', n); } }
function step(s, sec, input) {
  const dt = 1 / 60;
  for (let t = 0; t < sec; t += dt) SIM.update(s, dt, input || {});
}

ok(D.RIVALS.length === 3, '3 rivals');
ok(D.SHIP.fuelMax > 0 && D.SHIP.thrust > 0, 'ship stats sane');

const s = SIM.newGame();
ok(s.scene === 'title' && s.ship.fuel === D.SHIP.fuelMax && s.ship.hull === D.SHIP.hull, 'title with full fuel/hull');
SIM.start(s);
ok(s.scene === 'play' && s.distance === 0, 'race begins');

const vy0 = s.ship.vy;
step(s, 0.5, { thrust: true });
ok(s.ship.vy < vy0, 'thrust increases upward speed');
ok(s.ship.fuel < D.SHIP.fuelMax, 'fuel drains while thrusting');
ok(s.distance > 0, 'distance accumulates');

const x0 = s.ship.x;
step(s, 0.3, { left: true });
ok(s.ship.x < x0, 'steers left');
for (let i = 0; i < 300; i++) SIM.update(s, 1/60, { right: true });
ok(s.ship.x <= D.TRACK.w - D.SHIP.radius + 0.01, 'x clamped at right edge');

s.ship.fuel = 50;
step(s, 1, {});
ok(s.ship.fuel > 50, 'fuel regenerates');

step(s, 3, {});
ok(s.t > 0, 'time advances');

const s2 = SIM.newGame(); SIM.start(s2);
s2.asteroids.push({ x: s2.ship.x, y: s2.ship.y, vy: 0, vx: 0, r: 20, rot: 0 });
s2.ship.invuln = 0;
SIM.update(s2, 1 / 60, {});
ok(s2.ship.hull === D.SHIP.hull - 1, 'asteroid hit costs 1 hull');
ok(s2.ship.invuln > 0, 'invulnerability window granted');

const s3 = SIM.newGame(); SIM.start(s3);
s3.ship.hull = 1;
s3.asteroids.push({ x: s3.ship.x, y: s3.ship.y, vy: 0, vx: 0, r: 30, rot: 0 });
SIM.update(s3, 1 / 60, {});
ok(s3.scene === 'gameover' && s3.ship.hull === 0, 'last hull lost -> game over');

const s4 = SIM.newGame(); SIM.start(s4);
step(s4, 2, {});
ok(s4.rivals.every(r => r.d > 0), 'rivals make progress');

const s5 = SIM.newGame(); SIM.start(s5);
s5.ship.hull = 9999; // isolate race-progression from asteroid lethality
let guard = 0;
while (s5.scene === 'play' && guard++ < 60 * 120) {
  const wantThrust = s5.ship.fuel > 25 || s5.ship.vy > -80;
  SIM.update(s5, 1 / 60, { thrust: wantThrust });
}
ok(s5.scene === 'victory', 'reaching moon -> victory (t=' + (guard/60).toFixed(0) + 's, dist=' + Math.floor(s5.distance) + ')');
ok(s5.distance >= D.DISTANCE, 'full distance covered');
const place = SIM.placement(s5);
ok(place >= 1 && place <= 4, 'placement computed: ' + place);

const s6 = SIM.newGame(); SIM.start(s6);
for (let i = 0; i < 60 * 120 && s6.scene === 'play'; i++) SIM.update(s6, 1 / 60, {});
ok(s6.scene === 'gameover', 'idling loses the race to a rival');

const s7 = SIM.newGame(); Object.assign(s7, s5); SIM.start(s7);
ok(s7.scene === 'play' && s7.distance === 0 && s7.ship.hull === D.SHIP.hull, 'restart resets');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
