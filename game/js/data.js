// Moonbound Rivals — game data
window.SM_DATA = {
  TRACK: { w: 480, h: 720 },          // logical play field
  DISTANCE: 10000,                     // px to the moon
  SHIP: {
    radius: 14, thrust: 260,           // upward accel px/s^2 while thrusting
    drag: 0.6, lateralSpeed: 220, maxVy: -340, // terminal upward speed
    fuelMax: 100, fuelDrain: 10, fuelRegen: 8, // per second
    hull: 3,
  },
  RIVALS: [
    { name: 'Zorp',  color: '#ff7a5c', speed: 560, wobble: 0.8 },
    { name: 'Luma',  color: '#7ad4ff', speed: 520, wobble: 1.2 },
    { name: 'Grix',  color: '#c98aff', speed: 470, wobble: 0.5 },
  ],
  ASTEROIDS: { spawnEvery: [0.7, 1.4], speedMin: 60, speedMax: 160, radius: [10, 26] },
};
