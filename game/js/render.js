// Moonbound Rivals — canvas renderer: deep-space ascent race.
// Layered parallax starfield + nebulae, Earth below, growing moon,
// detailed ship with engine trail, tumbling asteroids, rival markers.
(function () {
'use strict';
const D = window.SM_DATA;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const FX = (window.FX = window.FX || {});

function resize() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}
window.addEventListener('resize', resize);

// deterministic star layers
const STARS = [];
(function () {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 220; i++) {
    STARS.push({
      x: rnd(), y: rnd(),
      layer: i % 3,                       // 0 far .. 2 near
      s: 0.6 + rnd() * (i % 3 === 2 ? 2.2 : 1.4),
      c: ['#cfe0ff', '#ffffff', '#ffe9c8', '#ffb8d0', '#b8ffe0'][Math.floor(rnd() * 5)],
      tw: rnd() * 6.28,
    });
  }
})();

function drawSpace(s) {
  const W = canvas.width, H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#03040e'); g.addColorStop(0.55, '#0a0e28'); g.addColorStop(1, '#101736');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // nebulae
  const t = s.t || 0;
  const neb = [
    [0.2, 0.3, 0.35, 'rgba(90,60,180,0.10)'], [0.8, 0.2, 0.3, 'rgba(50,130,170,0.09)'],
    [0.5, 0.75, 0.4, 'rgba(160,60,120,0.07)'], [0.1, 0.85, 0.3, 'rgba(40,140,100,0.06)'],
  ];
  for (const [nx, ny, nr, c] of neb) {
    const g2 = ctx.createRadialGradient(nx * W, ny * H, 0, nx * W, ny * H, nr * Math.min(W, H));
    g2.addColorStop(0, c); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(nx * W - nr * 400, ny * H - nr * 400, nr * 800, nr * 800);
  }
  // parallax stars scroll downward as you ascend
  const scroll = (s.distance || 0) * 0.012;
  for (const st of STARS) {
    const drift = scroll * (0.3 + st.layer * 0.5);
    const sy = ((st.y * H + drift * 60) % (H + 20)) - 10;
    const sx = ((st.x * W + Math.sin(t * 0.3 + st.tw) * 8) % W + W) % W;
    const tw = 0.6 + 0.4 * Math.sin(t * 2.2 + st.tw);
    ctx.globalAlpha = tw * (0.35 + st.layer * 0.3);
    ctx.fillStyle = st.c;
    ctx.fillRect(sx, sy, st.s, st.s);
    if (st.layer === 2 && st.s > 2) {
      ctx.globalAlpha *= 0.4;
      ctx.fillRect(sx - st.s, sy + st.s / 2 - 0.5, st.s * 3, 1);
      ctx.fillRect(sx + st.s / 2 - 0.5, sy - st.s, 1, st.s * 3);
    }
  }
  ctx.globalAlpha = 1;
}

function drawEarth(s) {
  const W = canvas.width, H = canvas.height;
  // atmosphere glow
  const ey = H + 80, er = W * 0.62;
  const ag = ctx.createRadialGradient(W / 2, ey - 60, er * 0.7, W / 2, ey - 60, er * 1.25);
  ag.addColorStop(0, 'rgba(90,160,255,0)'); ag.addColorStop(0.75, 'rgba(90,160,255,0.14)'); ag.addColorStop(1, 'rgba(90,160,255,0)');
  ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
  // planet
  const pg = ctx.createRadialGradient(W / 2 - er * 0.25, ey - er * 0.3, er * 0.2, W / 2, ey, er);
  pg.addColorStop(0, '#5a9ae0'); pg.addColorStop(0.6, '#2a5ab8'); pg.addColorStop(1, '#0d1030');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(W / 2, ey, er, 0, Math.PI * 2); ctx.fill();
  // continents
  ctx.fillStyle = 'rgba(90,170,90,0.55)';
  ctx.beginPath(); ctx.ellipse(W / 2 - er * 0.3, ey - er * 0.45, er * 0.22, er * 0.1, -0.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W / 2 + er * 0.2, ey - er * 0.6, er * 0.16, er * 0.08, 0.3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W / 2 + er * 0.1, ey - er * 0.1, er * 0.3, er * 0.12, 0.1, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.ellipse(W / 2 - er * 0.1, ey - er * 0.5, er * 0.35, er * 0.05, -0.15, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W / 2 + er * 0.3, ey - er * 0.25, er * 0.25, er * 0.04, 0.2, 0, 7); ctx.fill();
}

function drawMoon(s) {
  const W = canvas.width, H = canvas.height;
  const moonFrac = Math.min(1, s.distance / D.DISTANCE);
  const mr = 26 + moonFrac * 110;
  const mx = W / 2, my = H * 0.09;
  // glow
  FX && FX.glow && FX.glow(ctx, mx, my, mr * 2.2, '#e8e4d0', 0.25);
  const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
  mg.addColorStop(0, '#f4f0dc'); mg.addColorStop(1, '#b8b49a');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  // craters
  ctx.fillStyle = 'rgba(140,135,110,0.5)';
  const craters = [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.35, 0.09], [-0.15, 0.4, 0.11], [0.45, -0.1, 0.08]];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath(); ctx.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.3)';
    ctx.beginPath(); ctx.arc(mx + cx * mr - cr * mr * 0.25, my + cy * mr - cr * mr * 0.25, cr * mr * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,135,110,0.5)';
  }
}

function drawShip(s) {
  const W = canvas.width, H = canvas.height;
  const sh = s.ship;
  const sx = (sh.x / D.TRACK.w) * W;
  const sy = (sh.y / D.TRACK.h) * H;
  ctx.save(); ctx.translate(sx, sy);
  if (sh.invuln > 0 && Math.floor(s.t * 12) % 2 === 0) ctx.globalAlpha = 0.4;
  const tilt = (sh.vx || 0) * 0.001;
  ctx.rotate(tilt);
  // engine flame — layered
  const thrusting = s.particles.length > 0 || sh.vy < -60;
  if (thrusting) {
    const fl = 16 + Math.sin(s.t * 30) * 5;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
    fg.addColorStop(0, '#fff'); fg.addColorStop(0.3, '#ffd24d'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-7, 12); ctx.lineTo(0, 12 + fl); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
    // outer flicker
    ctx.fillStyle = 'rgba(255,120,60,0.5)';
    ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(0, 12 + fl * 0.6); ctx.lineTo(10, 12); ctx.closePath(); ctx.fill();
  }
  // hull — sleek racer
  ctx.fillStyle = '#4aa8ff';
  ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(14, 6); ctx.lineTo(10, 14); ctx.lineTo(4, 11);
  ctx.lineTo(-4, 11); ctx.lineTo(-10, 14); ctx.lineTo(-14, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // wings
  ctx.fillStyle = '#2a6ab8';
  ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-20, 10); ctx.lineTo(-12, 12); ctx.lineTo(-2, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(20, 10); ctx.lineTo(12, 12); ctx.lineTo(2, 6); ctx.closePath(); ctx.fill();
  // canopy
  const cg = ctx.createLinearGradient(0, -14, 0, 2);
  cg.addColorStop(0, '#dff0ff'); cg.addColorStop(1, '#4a90d0');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -8, 5.5, 9, 0, 0, Math.PI * 2); ctx.fill();
  // hull stripe
  ctx.fillStyle = '#ffd24d'; ctx.fillRect(-3, -2, 6, 3);
  // nav lights
  ctx.fillStyle = Math.sin(s.t * 6) > 0 ? '#ff4040' : '#802020';
  ctx.beginPath(); ctx.arc(-18, 8, 2, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(s.t * 6 + 3) > 0 ? '#40ff60' : '#206040';
  ctx.beginPath(); ctx.arc(18, 8, 2, 0, 7); ctx.fill();
  // invuln shield ring
  if (sh.invuln > 0) {
    ctx.strokeStyle = 'rgba(120,220,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -2, 30 + Math.sin(s.t * 10) * 3, 0, 7); ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawRivalMarkers(s) {
  const W = canvas.width, H = canvas.height;
  for (const r of s.rivals) {
    const ry = H - 70 - (r.d / D.DISTANCE) * (H - 190);
    // trail line to player marker side
    ctx.strokeStyle = r.color + '55'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(W * 0.12, ry); ctx.lineTo(W * 0.16, ry); ctx.stroke(); ctx.setLineDash([]);
    // ship icon
    ctx.save(); ctx.translate(W * 0.12, ry);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(r.name, W * 0.12 + 12, ry + 3);
    // progress %
    ctx.fillStyle = r.color + 'aa'; ctx.textAlign = 'right';
    ctx.fillText(Math.floor((r.d / D.DISTANCE) * 100) + '%', W * 0.16, ry + 3);
  }
}

function drawHUD(s) {
  const W = canvas.width, H = canvas.height;
  // progress rail — styled trajectory
  const bx = W - 34, by = H * 0.16, bh = H * 0.56;
  ctx.fillStyle = 'rgba(6,10,20,0.65)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 12, by - 40, 44, bh + 76, 8) : ctx.rect(bx - 12, by - 40, 44, bh + 76); ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,255,0.3)'; ctx.lineWidth = 1;
  ctx.strokeRect(bx - 11.5, by - 39.5, 43, bh + 75);
  // earth at bottom
  ctx.fillStyle = '#3a7bd5'; ctx.beginPath(); ctx.arc(bx, by + bh + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,160,255,0.4)'; ctx.beginPath(); ctx.arc(bx - 2, by + bh + 14, 11, 0, Math.PI * 2); ctx.fill();
  // moon at top
  ctx.fillStyle = '#e8e4d0'; ctx.beginPath(); ctx.arc(bx, by - 22, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,155,130,0.6)'; ctx.beginPath(); ctx.arc(bx - 3, by - 25, 2.5, 0, 7); ctx.fill();
  // rail
  ctx.fillStyle = '#22304a'; ctx.fillRect(bx - 3, by, 6, bh);
  // markers
  for (const r of s.rivals) {
    const rf = Math.min(1, r.d / D.DISTANCE);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(bx, by + bh - rf * bh, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
  }
  const pf = Math.min(1, s.distance / D.DISTANCE);
  ctx.fillStyle = '#4aa8ff';
  ctx.beginPath(); ctx.arc(bx, by + bh - pf * bh, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

  // fuel & hull panel bottom-left
  ctx.fillStyle = 'rgba(6,10,20,0.7)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(14, H - 74, 210, 58, 8) : ctx.rect(14, H - 74, 210, 58); ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,255,0.3)'; ctx.strokeRect(14.5, H - 73.5, 209, 57);
  ctx.fillStyle = '#8aa8c8'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'left';
  ctx.fillText('FUEL', 22, H - 60);
  ctx.fillStyle = '#22304a'; ctx.fillRect(22, H - 56, 150, 9);
  const fg = ctx.createLinearGradient(22, 0, 172, 0);
  fg.addColorStop(0, s.ship.fuel > 25 ? '#5fd35f' : '#ff5c5c'); fg.addColorStop(1, s.ship.fuel > 25 ? '#a0e890' : '#ff9080');
  ctx.fillStyle = fg; ctx.fillRect(22, H - 56, 150 * (s.ship.fuel / D.SHIP.fuelMax), 9);
  ctx.fillStyle = '#8aa8c8'; ctx.fillText('HULL', 22, H - 36);
  for (let i = 0; i < D.SHIP.hull; i++) {
    const on = i < s.ship.hull;
    ctx.fillStyle = on ? '#ff5c5c' : '#22304a';
    ctx.beginPath(); ctx.arc(34 + i * 22, H - 30, 7, 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffb0a0'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  // distance %
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 17px monospace';
  ctx.fillText(Math.floor(pf * 100) + '% TO THE MOON', W / 2, H - 24);
  ctx.fillStyle = '#8aa8c8'; ctx.font = '10px monospace';
  ctx.fillText('SPACE thrust · A/D steer', W / 2, H - 8);
  // message
  if (s.messageT > 0) {
    ctx.globalAlpha = Math.min(1, s.messageT);
    ctx.fillStyle = '#ffe97a'; ctx.font = 'bold 24px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
    ctx.fillText(s.message, W / 2, H * 0.4); ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function draw(s) {
  const W = canvas.width, H = canvas.height;
  drawSpace(s);
  if (s.scene === 'title') { drawEarth(s); drawMoon(s); drawTitle(); return; }
  drawEarth(s);
  drawMoon(s);
  if (s.scene === 'play') {
    const shx = (Math.random() - 0.5) * s.shake * 2, shy = (Math.random() - 0.5) * s.shake * 2;
    ctx.save(); ctx.translate(shx, shy);
    // asteroids — tumbling rocky bodies with craters
    for (const a of s.asteroids) {
      if (a.dead) continue;
      const sx = (a.x / D.TRACK.w) * W;
      const sy = (a.y / D.TRACK.h) * H;
      const ar = (a.r / D.TRACK.w) * W;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.rot);
      const ag2 = ctx.createRadialGradient(-ar * 0.3, -ar * 0.3, ar * 0.2, 0, 0, ar * 1.2);
      ag2.addColorStop(0, '#a89a88'); ag2.addColorStop(1, '#5a5048');
      ctx.fillStyle = ag2;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const rr = ar * (0.78 + 0.28 * Math.sin(i * 3.7 + a.rot));
        ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath(); ctx.fill();
      // craters
      ctx.fillStyle = 'rgba(40,36,32,0.4)';
      ctx.beginPath(); ctx.arc(ar * 0.25, -ar * 0.15, ar * 0.2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-ar * 0.3, ar * 0.3, ar * 0.14, 0, 7); ctx.fill();
      ctx.restore();
    }
    drawShip(s);
    // particles
    for (const p of s.particles) {
      const px = (p.x / D.TRACK.w) * W, py = (p.y / D.TRACK.h) * H;
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      FX && FX.glow && FX.glow(ctx, px, py, p.size * 3, p.color, a * 0.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(px, py, p.size * (0.6 + a * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawRivalMarkers(s);
    ctx.restore();
    drawHUD(s);
  } else {
    drawHUD(s);
  }
  if (s.scene === 'victory' || s.scene === 'gameover') drawEnd(s);
}

function drawEnd(s) {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = 'rgba(5,8,15,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (s.scene === 'victory') {
    FX && FX.glow && FX.glow(ctx, W / 2, H / 2 - 60, 160, '#ffd23f', 0.3);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 42px Georgia,serif';
    ctx.fillText('MOON LANDING!', W / 2, H / 2 - 60);
    const place = window.SM_SIM.placement(s);
    ctx.fillStyle = '#fff'; ctx.font = '20px monospace';
    ctx.fillText('You finished ' + ordinal(place) + ' of 4', W / 2, H / 2);
    const medals = ['🥇', '🥈', '🥉', '4th'];
    ctx.font = '42px serif'; ctx.fillText(medals[place - 1] || '', W / 2, H / 2 + 55);
  } else {
    ctx.fillStyle = '#ff5c5c'; ctx.font = 'bold 38px Georgia,serif';
    ctx.fillText('RACE LOST', W / 2, H / 2 - 40);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(s.message || 'The ship was destroyed.', W / 2, H / 2 + 6);
  }
  const pulse = 0.6 + Math.sin((s.t || 0) * 3) * 0.4;
  ctx.fillStyle = `rgba(138,168,200,${pulse})`; ctx.font = '15px monospace';
  ctx.fillText('Click or press Enter to race again', W / 2, H / 2 + 100);
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n + 'th';
}

function drawTitle() {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#050510'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // decorative rocket
  ctx.save(); ctx.translate(W / 2, H / 2 - 170); ctx.rotate(-0.2);
  ctx.fillStyle = '#4aa8ff';
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(14, 10); ctx.lineTo(8, 18); ctx.lineTo(-8, 18); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); ctx.ellipse(0, -8, 6, 10, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8e4d0'; ctx.font = 'bold 46px Georgia,serif';
  ctx.fillText("Benji's Moonbound Rivals", W / 2, H / 2 - 90);
  ctx.fillStyle = '#4aa8ff'; ctx.font = 'bold 30px Georgia,serif';
  ctx.fillText('First one to the Moon wins', W / 2, H / 2 - 48);
  ctx.fillStyle = '#8aa8c8'; ctx.font = '15px monospace';
  ctx.fillText('Hold SPACE or mouse button to thrust · A/D or arrows to steer', W / 2, H / 2 + 16);
  ctx.fillText('Dodge asteroids · Manage fuel · Beat Zorp, Luma & Grix', W / 2, H / 2 + 42);
  ctx.fillStyle = '#5fd35f'; ctx.font = '16px monospace';
  ctx.fillText('Click or press Enter to blast off', W / 2, H / 2 + 92);
}

window.SM_RENDER = { draw, resize };
})();
