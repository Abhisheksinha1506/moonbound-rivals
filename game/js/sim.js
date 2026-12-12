// Moonbound Rivals — simulation core
(function () {
'use strict';
const D = window.SM_DATA;

function newGame() {
  return {
    scene: 'title', t: 0,
    ship: { x: D.TRACK.w / 2, y: D.TRACK.h - 80, vy: 0, vx: 0, fuel: D.SHIP.fuelMax, hull: D.SHIP.hull, invuln: 0 },
    distance: 0,               // progress toward moon (0..DISTANCE)
    rivals: D.RIVALS.map(r => ({ ...r, d: 0 })),
    asteroids: [], particles: [],
    spawnT: 1.2, shake: 0, message: '', messageT: 0,
    won: false,
  };
}

function start(s) {
  Object.assign(s, newGame());
  s.scene = 'play';
  s.message = '3, 2, 1 — BLAST OFF!'; s.messageT = 2;
}

function update(s, dt, input) {
  if (s.scene !== 'play') return;
  s.t += dt;
  const sh = s.ship;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 10);
  if (s.messageT > 0) s.messageT -= dt;
  if (sh.invuln > 0) sh.invuln -= dt;

  // thrust & lateral
  const thrusting = input && input.thrust && sh.fuel > 0;
  if (thrusting) {
    sh.vy -= D.SHIP.thrust * dt;
    sh.fuel = Math.max(0, sh.fuel - D.SHIP.fuelDrain * dt);
    // exhaust particles
    s.particles.push({ x: sh.x + (Math.random() - 0.5) * 10, y: sh.y + 18, vx: (Math.random() - 0.5) * 40, vy: 120 + Math.random() * 80, life: 0.4, max: 0.4, color: '#ffb347', size: 3 });
  } else {
    sh.fuel = Math.min(D.SHIP.fuelMax, sh.fuel + D.SHIP.fuelRegen * dt);
  }
  // lateral
  let lat = 0;
  if (input) { if (input.left) lat -= 1; if (input.right) lat += 1; }
  sh.vx = lat * D.SHIP.lateralSpeed;
  // drag toward terminal
  sh.vy *= (1 - D.SHIP.drag * dt);
  sh.vy = Math.max(sh.vy, D.SHIP.maxVy);
  sh.vy = Math.min(sh.vy, 120); // can drift down slowly

  sh.x += sh.vx * dt;
  sh.y += sh.vy * dt;
  sh.x = Math.max(D.SHIP.radius, Math.min(D.TRACK.w - D.SHIP.radius, sh.x));
  // keep ship on screen vertically: scrolling world feel — ship stays near bottom third
  if (sh.y < D.TRACK.h * 0.3) sh.y = D.TRACK.h * 0.3;
  if (sh.y > D.TRACK.h - 40) sh.y = D.TRACK.h - 40;

  // progress = upward speed integrated
  const prog = Math.max(0, -sh.vy) * dt * 2.2 + (thrusting ? 30 * dt : 0);
  s.distance += prog;

  // rivals progress
  for (const r of s.rivals) {
    r.d += r.speed * dt * (0.85 + 0.3 * Math.sin(s.t * r.wobble + r.d * 0.01));
  }

  // asteroids
  s.spawnT -= dt;
  if (s.spawnT <= 0) {
    const [r0, r1] = D.ASTEROIDS.radius;
    const radius = r0 + Math.random() * (r1 - r0);
    s.asteroids.push({
      x: 30 + Math.random() * (D.TRACK.w - 60),
      y: -radius - 10,
      vy: D.ASTEROIDS.speedMin + Math.random() * (D.ASTEROIDS.speedMax - D.ASTEROIDS.speedMin),
      vx: (Math.random() - 0.5) * 60,
      r: radius, rot: Math.random() * 6,
    });
    const [a, b] = D.ASTEROIDS.spawnEvery;
    s.spawnT = a + Math.random() * (b - a);
  }
  for (const a of s.asteroids) {
    a.y += (a.vy + Math.max(0, -sh.vy) * 0.4) * dt;  // world scrolls past
    a.x += a.vx * dt; a.rot += dt * 2;
    if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx); }
    if (a.x > D.TRACK.w - a.r) { a.x = D.TRACK.w - a.r; a.vx = -Math.abs(a.vx); }
  }
  // collision
  for (const a of s.asteroids) {
    const d = Math.hypot(a.x - sh.x, a.y - sh.y);
    if (d < a.r + D.SHIP.radius && sh.invuln <= 0) {
      a.dead = true;
      sh.hull -= 1; sh.invuln = 1.2; s.shake = 6;
      s.particles.push({ x: sh.x, y: sh.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: '#ff5c5c', size: 10 });
      if (sh.hull <= 0) { sh.hull = 0; s.scene = 'gameover'; return; }
      s.message = 'Hull ' + sh.hull + '!'; s.messageT = 1.2;
    }
  }
  s.asteroids = s.asteroids.filter(a => !a.dead && a.y < D.TRACK.h + 40);

  // particles
  for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  s.particles = s.particles.filter(p => p.life > 0);

  // race end: player reaches moon, or a rival beats them there
  const lead = Math.max(...s.rivals.map(r => r.d));
  if (s.distance >= D.DISTANCE) { s.won = true; s.scene = 'victory'; }
  else {
    const winner = s.rivals.find(r => r.d >= D.DISTANCE);
    if (winner) { s.scene = 'gameover'; s.message = winner.name + ' reached the Moon first!'; s.messageT = 4; }
  }
}

function placement(s) {
  const all = [{ name: 'You', d: s.distance, color: '#4aa8ff' }, ...s.rivals];
  all.sort((a, b) => b.d - a.d);
  return all.findIndex(r => r.name === 'You') + 1;
}

window.SM_SIM = { newGame, start, update, placement, D };
})();
