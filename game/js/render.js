// Moonbound Rivals — canvas renderer.
// A vertical space race: the 480x720 race lane is drawn at its true shape in
// the middle of the window (it used to be stretched), with layered star
// fields that scroll as you climb, a moon that grows overhead and the Earth
// sinking away below. Your rocket and the three rivals are drawn as little
// crewed rockets; rivals fly in their own lanes beside yours, placed by how
// far ahead or behind they are. Asteroids are shaded, cratered rocks. The
// HUD has a race ladder, fuel gauge, hull lights and a progress readout.
// Reads the state and draws it; it never changes the rules.
(function () {
'use strict';
const D = window.SM_DATA;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
const INK = '#0b0d1c';
const MAX_RATIO = 2;
const YOU = '#4aa8ff';
const RIVAL_VIEW = 1400;          // distance ahead/behind at which a rival leaves the view
const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const look = { last: 0, burst: [], lastHull: null, lastScene: null };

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

// ---------- space ----------
function sky(cw, ch, dist, t) {
  const f = Math.min(1, dist / D.DISTANCE);
  ctx.fillStyle = FX.fade(ctx, 0, 0, 0, ch, [f > 0.5 ? '#04040e' : '#060820', '#0b1236', f < 0.3 ? '#1a2a5e' : '#0d1030']); ctx.fillRect(0, 0, cw, ch);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, c] of [[0.2, 0.3, 0.35, 'rgba(120,60,200,.10)'], [0.8, 0.6, 0.4, 'rgba(40,120,220,.08)']]) {
    const g = ctx.createRadialGradient(cw * x, ch * y, 0, cw * x, ch * y, Math.max(cw, ch) * r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  }
  ctx.restore();
  for (const [n, speed, size, a] of [[90, 0.05, 1, 0.5], [50, 0.12, 1.6, 0.75], [22, 0.3, 2.4, 1]]) {
    for (let i = 0; i < n; i++) {
      const x = FX.rnd(i * 7 + n) * cw, y = (FX.rnd(i * 13 + n) * ch + dist * speed) % ch;
      const tw = FX.view.calm ? 1 : 0.6 + 0.4 * Math.sin(t * 3 + i);
      ctx.globalAlpha = a * tw; ctx.fillStyle = i % 9 ? '#fff' : '#ffe0a0';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.globalAlpha = 1;
}
function moon(x, y, r) {
  FX.glow(ctx, x, y, r * 1.8, '#fff8dc', 0.25);
  FX.disc(ctx, x, y, r); ctx.fillStyle = FX.fade(ctx, x - r, y - r, x + r, y + r, ['#fbf7e6', '#d9d3b8', '#9e987e']); ctx.fill();
  ctx.save(); FX.disc(ctx, x, y, r); ctx.clip();
  for (const [dx, dy, cr] of [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.14], [0.35, -0.35, 0.1], [-0.1, 0.45, 0.09], [-0.5, 0.2, 0.08], [0.05, -0.02, 0.06]]) {
    FX.disc(ctx, x + dx * r, y + dy * r, cr * r); ctx.fillStyle = 'rgba(120,112,90,.45)'; ctx.fill();
    FX.disc(ctx, x + dx * r + cr * r * 0.2, y + dy * r + cr * r * 0.2, cr * r * 0.8); ctx.fillStyle = 'rgba(255,255,240,.15)'; ctx.fill();
  }
  FX.disc(ctx, x + r * 0.5, y + r * 0.4, r * 1.1); ctx.fillStyle = 'rgba(10,10,30,.25)'; ctx.fill();
  ctx.restore();
}
function earth(x, y, r, t) {
  FX.glow(ctx, x, y, r * 1.15, '#64b5f6', 0.35);
  FX.disc(ctx, x, y, r); ctx.fillStyle = FX.fade(ctx, x, y - r, x, y + r, ['#4fc3f7', '#1565c0', '#0d2a5e']); ctx.fill();
  ctx.save(); FX.disc(ctx, x, y, r); ctx.clip();
  const spin = FX.view.calm ? 0 : t * 4;
  ctx.fillStyle = '#43a047';
  for (let i = 0; i < 6; i++) { const cx = x + ((FX.rnd(i) * 2 - 1) * r + spin) % (r * 2) - r * 0.2, cy = y - r * (0.3 + FX.rnd(i * 3) * 0.5); FX.disc(ctx, cx, cy, r * (0.12 + FX.rnd(i * 5) * 0.12), r * 0.08); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 7; i++) { const cx = x + ((FX.rnd(i * 9) * 2 - 1) * r + spin * 1.6) % (r * 2) - r * 0.2, cy = y - r * (0.2 + FX.rnd(i * 11) * 0.7); FX.disc(ctx, cx, cy, r * 0.14, r * 0.03); ctx.fill(); }
  ctx.restore();
}

// ---------- craft ----------
function rocket(x, y, sc, body, trim, flame, t, crew) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  if (flame > 0) {
    const fl = FX.view.calm ? 1 : 1 + Math.sin(t * 40 + x) * 0.15;
    FX.glow(ctx, 0, 22, 22 * flame, '#ff9800', 0.6);
    FX.poly(ctx, [-7, 14, 0, 14 + 26 * flame * fl, 7, 14]); ctx.fillStyle = '#ff7043'; ctx.fill();
    FX.poly(ctx, [-4, 14, 0, 14 + 15 * flame * fl, 4, 14]); ctx.fillStyle = '#fff59d'; ctx.fill();
  }
  for (const d of [-1, 1]) { FX.poly(ctx, [d * 8, 2, d * 17, 14, d * 17, 18, d * 6, 14]); fill(trim, 1.8); }
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(12, -12, 11, 6, 8, 15); ctx.lineTo(-8, 15); ctx.bezierCurveTo(-11, 6, -12, -12, 0, -22); ctx.closePath();
  fill(FX.fade(ctx, -10, 0, 10, 0, ['#e3e8ef', '#ffffff', '#9aa6b5']), 2);
  ctx.save(); ctx.clip(); ctx.fillStyle = body; ctx.fillRect(-12, -24, 24, 9); ctx.fillRect(-12, 8, 24, 8); ctx.restore();
  FX.disc(ctx, 0, -4, 5.5); fill('#203050', 1.6);
  if (crew) { FX.disc(ctx, 0, -3, 3.4); ctx.fillStyle = crew; ctx.fill(); FX.disc(ctx, -1.6, -5.6, 1.4); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(); }
  FX.poly(ctx, [-2, 14, 2, 14, 1, 18, -1, 18]); fill(trim, 1.4);
  ctx.restore();
}
function asteroid(x, y, r, rot, i) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const pts = []; for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, rr = r * (0.8 + 0.3 * Math.sin(j * 3.7 + i)); pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
  FX.poly(ctx, pts); fill(FX.fade(ctx, -r, -r, r, r, ['#b0a08a', '#7a6a58', '#4a3e34']), 2);
  for (const [dx, dy, cr] of [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.16], [0.1, -0.45, 0.12]]) { FX.disc(ctx, dx * r, dy * r, cr * r); ctx.fillStyle = 'rgba(40,30,25,.45)'; ctx.fill(); FX.disc(ctx, dx * r - cr * r * 0.25, dy * r - cr * r * 0.25, cr * r * 0.5); ctx.fillStyle = 'rgba(255,240,220,.15)'; ctx.fill(); }
  ctx.restore();
}

// ---------- race field ----------
function field(cw, ch) {
  const sc = Math.min(cw / D.TRACK.w, ch / D.TRACK.h), fw = D.TRACK.w * sc, fh = D.TRACK.h * sc;
  const ox = (cw - fw) / 2, oy = (ch - fh) / 2;
  return { sc, fw, fh, ox, oy };
}
function race(s, cw, ch, t) {
  const F = field(cw, ch), f = Math.min(1, s.distance / D.DISTANCE);
  const shake = FX.view.calm ? 0 : s.shake;
  const shx = Math.sin(t * 90) * shake, shy = Math.cos(t * 70) * shake;
  sky(cw, ch, s.distance, t);
  moon(cw / 2, F.oy + F.fh * (0.05 + 0.03 * (1 - f)), 26 * F.sc + f * 120 * F.sc);
  const er = Math.max(cw * 0.6, F.fw);
  earth(cw / 2, ch + er * (0.55 + f * 0.6), er, t);                         // sinks away as you climb
  // lane edges
  ctx.strokeStyle = 'rgba(120,170,255,.12)'; ctx.lineWidth = 2; ctx.setLineDash([10, 14]); ctx.lineDashOffset = -s.distance * 0.3;
  ctx.beginPath(); ctx.moveTo(F.ox, 0); ctx.lineTo(F.ox, ch); ctx.moveTo(F.ox + F.fw, 0); ctx.lineTo(F.ox + F.fw, ch); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(F.ox + shx, F.oy + shy); ctx.scale(F.sc, F.sc);
  // rivals in side lanes: higher on screen = further ahead of you
  s.rivals.forEach((r, i) => {
    const gap = r.d - s.distance, rx = [70, D.TRACK.w - 70, 150][i], ry = s.ship.y - gap / RIVAL_VIEW * D.TRACK.h * 0.6;
    if (ry < -40 || ry > D.TRACK.h + 40) {
      const ay = ry < 0 ? 18 : D.TRACK.h - 18, up = ry < 0;
      FX.poly(ctx, [rx, ay + (up ? -10 : 10), rx - 9, ay, rx + 9, ay]); fill(r.color, 1.5);
      FX.text(ctx, `${r.name} ${Math.abs(Math.round(gap))}`, rx, ay + (up ? 22 : -14), { size: 11, weight: 700, font: FONT, color: r.color, line: INK, width: 3 });
      return;
    }
    ctx.globalAlpha = 0.85; rocket(rx, ry, 0.9, r.color, r.color, 0.8, t + i, '#ffd180'); ctx.globalAlpha = 1;
    FX.text(ctx, r.name, rx, ry + 36, { size: 11, weight: 700, font: FONT, color: r.color, line: INK, width: 3 });
  });
  for (let i = 0; i < s.asteroids.length; i++) { const a = s.asteroids[i]; asteroid(a.x, a.y, a.r, a.rot, i); }
  for (const p of s.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a; FX.disc(ctx, p.x, p.y, p.size * (p.size > 6 ? 2 - a : 0.6 + a)); ctx.fillStyle = p.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sh = s.ship, blink = sh.invuln > 0 && !FX.view.calm && Math.floor(t * 12) % 2 === 0;
  if (sh.invuln > 0) { ctx.strokeStyle = 'rgba(130,200,255,.6)'; ctx.lineWidth = 2; FX.disc(ctx, sh.x, sh.y, 24); ctx.stroke(); }
  ctx.globalAlpha = blink ? 0.4 : 1;
  const burning = sh.vy < -20 || s.particles.some(p => p.color === '#ffb347' && p.life > p.max - 0.05);
  rocket(sh.x, sh.y, 1.1, YOU, '#1e88e5', burning ? 1 : 0.35, t, '#ffd180');
  ctx.globalAlpha = 1;
  for (const b of look.burst) { const a = b.life / 0.6; ctx.globalAlpha = a; ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 3; FX.disc(ctx, b.x, b.y, 14 + (1 - a) * 40); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.restore();
  return F;
}

// ---------- HUD ----------
function hud(s, cw, ch, F) {
  const f = Math.min(1, s.distance / D.DISTANCE), narrow = cw < 640;
  // race ladder (right)
  const lx = narrow ? cw - 22 : Math.min(cw - 40, F.ox + F.fw + 40), ly = 70, lh = ch - 190;
  FX.box(ctx, lx - 10, ly - 26, 20, lh + 52, 10); fill('rgba(10,14,40,.8)', 2);
  moon(lx, ly - 12, 9); FX.disc(ctx, lx, ly + lh + 12, 9); ctx.fillStyle = '#1e88e5'; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(lx - 2, ly, 4, lh);
  const marks = [{ name: 'You', d: s.distance, color: YOU }, ...s.rivals];
  marks.forEach((m, i) => {
    const y = ly + lh - Math.min(1, m.d / D.DISTANCE) * lh, me = i === 0;
    FX.disc(ctx, lx, y, me ? 7 : 5); fill(m.color, me ? 2.5 : 1.5);
    if (!narrow) FX.text(ctx, m.name, lx - 14, y + 4, { size: me ? 13 : 11, weight: 700, font: FONT, color: m.color, align: 'right', line: INK, width: 3 });
  });
  // fuel + hull (bottom left)
  const bx = narrow ? 12 : Math.max(12, F.ox - 196), by = ch - 74;
  FX.box(ctx, bx, by, 184, 60, 12); fill('rgba(10,14,40,.85)', 2);
  FX.text(ctx, 'FUEL', bx + 12, by + 22, { size: 12, weight: 800, font: FONT, color: '#b3c7ff', align: 'left' });
  const fu = s.ship.fuel / D.SHIP.fuelMax;
  FX.bar(ctx, bx + 52, by + 11, 120, 14, fu, fu > 0.25 ? ['#69f0ae', '#00c853'] : ['#ff8a80', '#d50000']);
  FX.text(ctx, 'HULL', bx + 12, by + 48, { size: 12, weight: 800, font: FONT, color: '#b3c7ff', align: 'left' });
  for (let i = 0; i < D.SHIP.hull; i++) { const on = i < s.ship.hull; if (on) FX.glow(ctx, bx + 62 + i * 24, by + 44, 12, '#ff5252', 0.5); FX.disc(ctx, bx + 62 + i * 24, by + 44, 7); fill(on ? '#ff5252' : '#37474f', 1.8); }
  // place + progress (bottom centre)
  const place = window.SM_SIM.placement(s), pw = 220, px = cw / 2 - pw / 2;
  FX.box(ctx, px, 12, pw, 44, 22); fill('rgba(10,14,40,.85)', 2);
  FX.text(ctx, ordinal(place), px + 34, 43, { size: 24, weight: 900, font: FONT, color: place === 1 ? '#ffd54f' : '#fff' });
  FX.text(ctx, `${Math.floor(f * 100)}% to the Moon`, px + 132, 40, { size: 15, weight: 700, font: FONT, color: '#e3f2fd' });
  if (s.messageT > 0 && s.scene === 'play') {
    ctx.globalAlpha = Math.min(1, s.messageT);
    FX.text(ctx, s.message, cw / 2, ch * 0.36, { size: Math.min(30, cw / 16), weight: 900, font: FONT, color: '#ffe57f', line: INK, width: 6, fit: cw - 30 });
    ctx.globalAlpha = 1;
  }
}
function ordinal(n) { return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n + 'th'; }
function card(cw, ch, h) {
  const w = Math.min(560, cw - 30), x = cw / 2 - w / 2, y = ch / 2 - h / 2;
  FX.box(ctx, x, y, w, h, 18); fill('rgba(8,10,30,.9)', 3); ctx.strokeStyle = 'rgba(130,180,255,.5)'; ctx.lineWidth = 2; FX.box(ctx, x + 8, y + 8, w - 16, h - 16, 12); ctx.stroke();
  return { x, y, w };
}
function pulse(t) { return FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35; }
function end(s, cw, ch, t) {
  ctx.fillStyle = 'rgba(4,6,18,.55)'; ctx.fillRect(0, 0, cw, ch);
  if (s.scene === 'victory') {
    const c = card(cw, ch, 250), place = window.SM_SIM.placement(s);
    FX.text(ctx, 'MOON LANDING!', cw / 2, c.y + 62, { size: Math.min(44, c.w / 10), weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 6 });
    const col = ['#ffd54f', '#cfd8dc', '#d7a26a', '#90a4ae'][place - 1] || '#90a4ae';
    FX.glow(ctx, cw / 2, c.y + 130, 50, col, 0.5);
    FX.disc(ctx, cw / 2, c.y + 130, 32); fill(col, 3);
    FX.text(ctx, ordinal(place), cw / 2, c.y + 140, { size: 24, weight: 900, font: FONT, color: INK });
    FX.text(ctx, `You finished ${ordinal(place)} of 4`, cw / 2, c.y + 194, { size: 18, weight: 700, font: FONT, color: '#e3f2fd' });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click or press Enter to race again', cw / 2, c.y + 230, { size: 15, weight: 700, font: FONT, color: '#90caf9' }); ctx.globalAlpha = 1;
  } else {
    const c = card(cw, ch, 200);
    FX.text(ctx, 'RACE LOST', cw / 2, c.y + 64, { size: Math.min(42, c.w / 10), weight: 900, font: FONT, color: '#ff5252', line: INK, width: 6 });
    FX.text(ctx, s.message && s.ship.hull > 0 ? s.message : 'The ship was destroyed.', cw / 2, c.y + 112, { size: 18, weight: 700, font: FONT, color: '#e3f2fd', fit: c.w - 40 });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click or press Enter to race again', cw / 2, c.y + 166, { size: 15, weight: 700, font: FONT, color: '#90caf9' }); ctx.globalAlpha = 1;
  }
}
function title(cw, ch, t) {
  sky(cw, ch, t * 60, t);
  const r = Math.min(cw, ch) * 0.2;
  moon(cw * 0.72, ch * 0.28, r);
  const er = Math.max(cw * 0.7, ch * 0.6);
  earth(cw * 0.5, ch + er * 0.72, er, t);
  const bob = FX.view.calm ? 0 : Math.sin(t * 2) * 6;
  const sc = Math.min(cw, ch) / 260;
  rocket(cw * 0.14, ch * 0.5 + bob, sc, YOU, '#1e88e5', 1, t, '#ffd180');
  D.RIVALS.forEach((rv, i) => rocket(cw * (0.8 + i * 0.07), ch * (0.66 - i * 0.04) + Math.sin(t * 2 + i) * 4, sc * 0.55, rv.color, rv.color, 0.8, t + i, '#ffd180'));
  const c = card(cw, ch, 230);
  FX.text(ctx, 'MOONBOUND RIVALS', cw / 2, c.y + 62, { size: Math.min(46, c.w / 11), weight: 900, font: FONT, color: '#fff8e1', line: INK, width: 6, fit: c.w - 30 });
  FX.text(ctx, 'First one to the Moon wins', cw / 2, c.y + 98, { size: 20, weight: 700, font: FONT, color: YOU });
  FX.text(ctx, 'Hold SPACE or the mouse button to thrust · A/D or arrows to steer', cw / 2, c.y + 132, { size: 14, weight: 400, font: FONT, color: '#b3c7ff', fit: c.w - 30 });
  FX.text(ctx, 'Dodge asteroids · Manage fuel · Beat Zorp, Luma & Grix', cw / 2, c.y + 156, { size: 14, weight: 400, font: FONT, color: '#b3c7ff', fit: c.w - 30 });
  ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click or press Enter to blast off', cw / 2, c.y + 200, { size: 17, weight: 800, font: FONT, color: '#69f0ae' }); ctx.globalAlpha = 1;
}

function bursts(s, dt) {
  // a ring where the ship was hit, drawn from hull changes only
  if (s.scene !== 'play') { look.lastHull = null; look.burst.length = 0; return; }
  if (look.lastHull != null && s.ship.hull < look.lastHull && !FX.view.calm) look.burst.push({ x: s.ship.x, y: s.ship.y, life: 0.6 });
  look.lastHull = s.ship.hull;
  for (const b of look.burst) b.life -= dt;
  look.burst = look.burst.filter(b => b.life > 0);
}

function draw(s) {
  const { v, cw, ch } = begin(), t = v.t;
  if (s.scene === 'title') { title(cw, ch, t); return; }
  bursts(s, v.dt);
  const F = race(s, cw, ch, t);
  FX.vignette(ctx, 0.4);
  hud(s, cw, ch, F);
  if (s.scene === 'victory' || s.scene === 'gameover') end(s, cw, ch, t);
}

window.SM_RENDER = { draw, resize };
})();
