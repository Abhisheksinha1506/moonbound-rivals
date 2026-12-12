// Moonbound Rivals — canvas renderer
(function () {
'use strict';
const D = window.SM_DATA;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}
window.addEventListener('resize', resize);

function draw(s) {
  const W = canvas.width, H = canvas.height;
  // space bg
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#050510'); g.addColorStop(1, '#0d1030');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // stars (parallax scroll with distance)
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 80; i++) {
    const sx = ((i * 167.3) % W);
    const sy = ((i * 211.7 + s.distance * 0.15) % H);
    ctx.globalAlpha = 0.3 + 0.7 * ((i * 37) % 10) / 10;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  if (s.scene === 'title') { drawTitle(); return; }

  drawRace(s);
  drawHUD(s);
  if (s.scene === 'victory' || s.scene === 'gameover') drawEnd(s);
}

function drawRace(s) {
  const W = canvas.width, H = canvas.height;
  const shx = (Math.random() - 0.5) * s.shake * 2, shy = (Math.random() - 0.5) * s.shake * 2;
  ctx.save(); ctx.translate(shx, shy);

  // moon at top (grows as you approach)
  const moonFrac = Math.min(1, s.distance / D.DISTANCE);
  const mr = 20 + moonFrac * 60;
  const mx = W / 2, my = H * 0.08;
  ctx.fillStyle = '#e8e4d0';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,155,130,0.6)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, Math.PI * 2); ctx.fill();

  // earth below (receding)
  const ey = H + 60, er = W * 0.5;
  const eg = ctx.createRadialGradient(W / 2, ey, 10, W / 2, ey, er);
  eg.addColorStop(0, '#3a7bd5'); eg.addColorStop(1, '#0d1030');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(W / 2, ey, er, 0, Math.PI * 2); ctx.fill();

  // rivals as distant markers on progress rail
  for (const r of s.rivals) {
    const ry = H - 60 - (r.d / D.DISTANCE) * (H - 160);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(W * 0.12, ry, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(r.name, W * 0.12 + 12, ry + 3);
  }

  // asteroids
  for (const a of s.asteroids) {
    const sx = (a.x / D.TRACK.w) * W;
    const sy = (a.y / D.TRACK.h) * H;
    const ar = (a.r / D.TRACK.w) * W;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.rot);
    ctx.fillStyle = '#8a7f72';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = ar * (0.8 + 0.3 * Math.sin(i * 3.7));
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ship
  const sh = s.ship;
  const sx = (sh.x / D.TRACK.w) * W;
  const sy = (sh.y / D.TRACK.h) * H;
  ctx.save(); ctx.translate(sx, sy);
  if (sh.invuln > 0 && Math.floor(s.t * 12) % 2 === 0) ctx.globalAlpha = 0.4;
  // flame
  if (s.particles.length || true) {
    const fl = 8 + Math.sin(s.t * 30) * 4;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 14 + fl); ctx.lineTo(6, 14); ctx.closePath(); ctx.fill();
  }
  // body
  ctx.fillStyle = '#4aa8ff';
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(12, 10); ctx.lineTo(6, 14); ctx.lineTo(-6, 14); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath(); ctx.ellipse(0, -4, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  // particles
  for (const p of s.particles) {
    const px = (p.x / D.TRACK.w) * W, py = (p.y / D.TRACK.h) * H;
    ctx.globalAlpha = p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHUD(s) {
  const W = canvas.width, H = canvas.height;
  // distance bar (right side)
  const bx = W - 30, by = H * 0.15, bh = H * 0.6;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(bx - 8, by - 8, 16, bh + 16);
  ctx.fillStyle = '#333'; ctx.fillRect(bx - 4, by, 8, bh);
  // moon icon at top
  ctx.fillStyle = '#e8e4d0'; ctx.beginPath(); ctx.arc(bx, by - 14, 8, 0, Math.PI * 2); ctx.fill();
  // earth at bottom
  ctx.fillStyle = '#3a7bd5'; ctx.beginPath(); ctx.arc(bx, by + bh + 10, 8, 0, Math.PI * 2); ctx.fill();
  // player marker
  const pf = Math.min(1, s.distance / D.DISTANCE);
  ctx.fillStyle = '#4aa8ff';
  ctx.beginPath(); ctx.arc(bx, by + bh - pf * bh, 6, 0, Math.PI * 2); ctx.fill();
  // rival markers
  for (const r of s.rivals) {
    const rf = Math.min(1, r.d / D.DISTANCE);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(bx, by + bh - rf * bh, 4, 0, Math.PI * 2); ctx.fill();
  }

  // fuel & hull (bottom left)
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(14, H - 60, 160, 46);
  ctx.fillStyle = '#333'; ctx.fillRect(18, H - 56, 152, 10);
  ctx.fillStyle = s.ship.fuel > 25 ? '#5fd35f' : '#ff5c5c';
  ctx.fillRect(18, H - 56, 152 * (s.ship.fuel / D.SHIP.fuelMax), 10);
  ctx.fillStyle = '#fff'; ctx.font = '10px monospace'; ctx.textAlign = 'left';
  ctx.fillText('FUEL', 18, H - 40);
  for (let i = 0; i < D.SHIP.hull; i++) {
    ctx.fillStyle = i < s.ship.hull ? '#ff5c5c' : '#333';
    ctx.beginPath(); ctx.arc(30 + i * 18, H - 26, 6, 0, Math.PI * 2); ctx.fill();
  }

  // distance %
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace';
  ctx.fillText(Math.floor(pf * 100) + '% TO THE MOON', W / 2, H - 20);

  // message
  if (s.messageT > 0) {
    ctx.globalAlpha = Math.min(1, s.messageT);
    ctx.fillStyle = '#ffe97a'; ctx.font = 'bold 22px Georgia,serif';
    ctx.fillText(s.message, W / 2, H * 0.4);
    ctx.globalAlpha = 1;
  }
}

function drawEnd(s) {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = 'rgba(5,8,15,0.7)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (s.scene === 'victory') {
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 40px Georgia,serif';
    ctx.fillText('MOON LANDING!', W / 2, H / 2 - 50);
    const place = window.SM_SIM.placement(s);
    ctx.fillStyle = '#fff'; ctx.font = '20px monospace';
    ctx.fillText('You finished ' + ordinal(place) + ' of 4', W / 2, H / 2);
    const medals = ['🥇', '🥈', '🥉', '4th'];
    ctx.font = '40px serif'; ctx.fillText(medals[place - 1] || '', W / 2, H / 2 + 50);
  } else {
    ctx.fillStyle = '#ff5c5c'; ctx.font = 'bold 36px Georgia,serif';
    ctx.fillText('RACE LOST', W / 2, H / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(s.message || 'The ship was destroyed.', W / 2, H / 2 + 10);
  }
  ctx.fillStyle = '#8aa8c8'; ctx.font = '15px monospace';
  ctx.fillText('Click or press Enter to race again', W / 2, H / 2 + 90);
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n + 'th';
}

function drawTitle() {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#050510'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8e4d0'; ctx.font = 'bold 44px Georgia,serif';
  ctx.fillText("Benji's Moonbound Rivals", W / 2, H / 2 - 70);
  ctx.fillStyle = '#4aa8ff'; ctx.font = 'bold 30px Georgia,serif';
  ctx.fillText('First one to the Moon wins', W / 2, H / 2 - 30);
  ctx.fillStyle = '#8aa8c8'; ctx.font = '15px monospace';
  ctx.fillText('Hold SPACE or mouse button to thrust · A/D or arrows to steer', W / 2, H / 2 + 25);
  ctx.fillText('Dodge asteroids · Manage fuel · Beat Zorp, Luma & Grix', W / 2, H / 2 + 50);
  ctx.fillStyle = '#5fd35f'; ctx.font = '16px monospace';
  ctx.fillText('Click or press Enter to blast off', W / 2, H / 2 + 100);
}

window.SM_RENDER = { draw, resize };
})();
