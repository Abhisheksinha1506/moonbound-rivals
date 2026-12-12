// Moonbound Rivals — input shell + loop
(function () {
'use strict';
const SIM = window.SM_SIM;
const R = window.SM_RENDER;
const s = SIM.newGame();
const canvas = document.getElementById('game');
const input = { thrust: false, left: false, right: false };
const keys = {};

window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ') { input.thrust = true; e.preventDefault(); }
  if (s.scene !== 'play') {
    if (e.key === 'Enter' || e.key === ' ') { const n = SIM.newGame(); Object.assign(s, n); SIM.start(s); }
  }
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
  if (e.key === ' ') input.thrust = false;
});
canvas.addEventListener('mousedown', () => {
  if (s.scene === 'play') input.thrust = true;
  else { const n = SIM.newGame(); Object.assign(s, n); SIM.start(s); }
});
window.addEventListener('mouseup', () => { input.thrust = false; });
canvas.addEventListener('touchstart', e => { e.preventDefault(); if (s.scene === 'play') input.thrust = true; else { const n = SIM.newGame(); Object.assign(s, n); SIM.start(s); } }, { passive: false });
canvas.addEventListener('touchend', () => { input.thrust = false; });

function sync() {
  input.left = !!(keys['a'] || keys['arrowleft']);
  input.right = !!(keys['d'] || keys['arrowright']);
}

let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  sync();
  SIM.update(s, dt, input);
  R.draw(s);
  requestAnimationFrame(loop);
}
R.resize();
requestAnimationFrame(loop);

window.__SM__ = { state: s, sim: SIM };
})();
