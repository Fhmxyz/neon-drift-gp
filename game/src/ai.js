// Rival AI: chase a point ahead on the centreline, brake for corners,
// and rubber-band gently so the field stays close for a whole race.
import { curvatureAt, pointAt } from './trackmath.js';

// How far ahead (in metres) each rival aims, by skill: quicker rivals
// look further ahead and cut corners tighter.
export function aiInput(car, track, player, dt, time) {
  const loop = track.loop;
  const def = car.def;
  const lookAhead = 150 + def.skill * 130;
  const target = pointAt(loop, car.progress + lookAhead);
  // Each rival holds its own racing line across the track width, so the
  // pack spreads out instead of queueing on the centreline.
  const lineSeed = [...def.name].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const lineOffset = ((lineSeed % 61) - 30);
  const tx = target.x + -Math.sin(target.heading) * lineOffset;
  const ty = target.y + Math.cos(target.heading) * lineOffset;

  // Steering: angle to the target point, relative to current heading.
  const dx = tx - car.x;
  const dy = ty - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  let steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner ahead? Brake early: sample curvature 220m up the road.
  const idx = Math.round((car.progress + 220) / loop.length * loop.points.length) % loop.points.length;
  const curve = Math.abs(curvatureAt(loop, idx));
  const cornerSpeed = curve > 0.0009 ? 150 : curve > 0.0005 ? 210 : 320;
  let throttle = 1;
  const speed = Math.abs(car.speed);
  if (speed > cornerSpeed) throttle = 0.25;
  if (curve > 0.0012 && speed > 170) throttle = -0.6;

  // Rubber-banding: a rival far behind the player gets a small push,
  // one far ahead gets a small leash. Keeps the pack together.
  const gap = player.totalProgress - car.totalProgress;
  let band = 0;
  if (gap > 500) band = 0.10;       // player pulling away: rival hurries
  else if (gap > 250) band = 0.05;
  else if (gap < -600) band = -0.08; // rival pulling away: eases off
  else if (gap < -300) band = -0.04;

  // Slight human wobble so rivals don't look like trains.
  const wobble = Math.sin(time * 1.7 + car.def.name.length * 2.1) * 0.06;
  steer = Math.max(-1, Math.min(1, steer + wobble));

  // Nitro on the straights, sparingly.
  const nitro = curve < 0.0004 && speed > 200 && car.nitro > 0.5 && ((time * 0.37 + car.def.top) % 1) < 0.4;

  return { throttle, steer, nitro, band };
}

// Race position of every car, 1 = leader. Sorted by total progress.
export function racePositions(cars) {
  const sorted = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
  const pos = new Map();
  sorted.forEach((c, i) => pos.set(c, i + 1));
  return pos;
}
