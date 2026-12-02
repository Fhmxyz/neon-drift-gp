// Car roster: one player car and five rivals. Silhouettes differ by
// body style (wedge, hatchback, long GT, open-wheel, van-like hauler),
// so the field reads at a glance even in the minimap.

export const BODY_STYLES = {
  wedge:   { nose: 1.0, tail: 0.72, cabin: 0.42, spoiler: true },
  hatch:   { nose: 0.86, tail: 0.9, cabin: 0.62, spoiler: false },
  gt:      { nose: 1.14, tail: 0.8, cabin: 0.5, spoiler: true },
  open:    { nose: 1.2, tail: 0.6, cabin: 0.3, spoiler: true },
  hauler:  { nose: 0.8, tail: 1.0, cabin: 0.7, spoiler: false },
};

// Base stats are in arcade units: top speed ~ 330 world units/s,
// acceleration in units/s^2. Upgrades (economy.js) multiply these.
export const CARS = [
  { id: 'player', name: 'You',       style: 'wedge',  color: '#ffcf3f', trim: '#1c1c22', top: 332, accel: 250, grip: 1.0,  skill: 1.0 },
  { id: 'vex',    name: 'Vex',      style: 'gt',     color: '#ff3b5b', trim: '#2a0e14', top: 338, accel: 238, grip: 0.99, skill: 0.97 },
  { id: 'nova',   name: 'Nova',     style: 'open',   color: '#35f0ff', trim: '#0e2a2e', top: 344, accel: 232, grip: 0.97, skill: 0.94 },
  { id: 'moss',   name: 'Moss',     style: 'hatch',  color: '#7dff5e', trim: '#14220e', top: 326, accel: 258, grip: 1.01, skill: 0.92 },
  { id: 'onyx',   name: 'Onyx',     style: 'gt',     color: '#b98cff', trim: '#1e1430', top: 330, accel: 244, grip: 0.98, skill: 0.9 },
  { id: 'rust',   name: 'Rust',     style: 'hauler', color: '#ff8a3c', trim: '#2e1a0c', top: 318, accel: 262, grip: 1.03, skill: 0.88 },
];

export const PLAYER_DEF = CARS[0];
export const RIVAL_DEFS = CARS.slice(1);

export function carColor(id) {
  const def = CARS.find((c) => c.id === id);
  return def ? def.color : '#ffffff';
}
