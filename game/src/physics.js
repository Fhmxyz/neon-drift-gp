// Arcade car physics: one state object per car, stepped at fixed dt.
// Heading vs velocity are decoupled so drifts read: the car slides
// sideways when steering hard at speed, then grips back up.
import { nearestOnTrack, lateralOffset, pointAt } from './trackmath.js';

export const CAR_LENGTH = 46;
export const CAR_WIDTH = 24;

export function makeCarState(def, track, gridSlot, progressOffset = 0) {
  const start = pointAt(track.loop, progressOffset - gridSlot * 34);
  const lat = (gridSlot % 2 === 0 ? -1 : 1) * 26;
  const nx = -Math.sin(start.heading);
  const ny = Math.cos(start.heading);
  return {
    def,
    x: start.x + nx * lat,
    y: start.y + ny * lat,
    heading: start.heading,
    vx: 0,
    vy: 0,
    speed: 0,
    steer: 0,
    drift: 0,          // 0..1, how sideways the car is travelling
    offTrack: false,
    nitro: 1.0,        // 0..1 meter
    boosting: false,
    lap: 1,
    progress: 0,       // metres along the loop this lap
    totalProgress: 0,  // metres over the whole race (lap * length + progress)
    lastIndex: 0,
    finished: false,
    finishTime: 0,
    bestLap: 0,
    lapStart: 0,
    sparks: 0,         // frames since a wall scrape, for the renderer
    smoke: 0,
  };
}

// One physics step. `input` = { throttle: -1..1, steer: -1..1, nitro: bool }.
// `mods` = { top, accel, grip } after upgrades and weather.
export function stepCar(car, input, mods, track, dt, time) {
  const loop = track.loop;
  const halfW = track.width / 2;

  // --- steering: sharper at low speed, damped at top speed ---
  const speedAbs = Math.abs(car.speed);
  const steerAuthority = 2.6 * Math.max(0.35, 1 - speedAbs / (mods.top * 1.5));
  const targetSteer = input.steer * steerAuthority;
  car.steer += (targetSteer - car.steer) * Math.min(1, dt * 10);
  car.heading += car.steer * dt * Math.min(1, 0.25 + speedAbs / 120) * Math.sign(car.speed || 1);

  // --- longitudinal: engine, brake, drag, off-track drag ---
  const near = nearestOnTrack(loop, car.x, car.y, car.lastIndex);
  car.lastIndex = near.index;
  const lat = lateralOffset(loop, near.index, car.x, car.y);
  car.offTrack = Math.abs(lat) > halfW - 6;
  const surface = car.offTrack ? 0.42 : 1.0;

  let top = mods.top * surface;
  if (car.offTrack) top *= 0.55;
  const boosting = input.nitro && car.nitro > 0.02 && input.throttle > 0;
  if (boosting) {
    top *= 1.28;
    car.nitro = Math.max(0, car.nitro - dt * 0.45);
  } else {
    car.nitro = Math.min(1, car.nitro + dt * 0.03);
  }
  car.boosting = boosting;

  const engine = input.throttle > 0 ? mods.accel * input.throttle : 0;
  const brake = input.throttle < 0 ? mods.accel * 1.6 * -input.throttle : 0;
  car.speed += (engine - brake) * dt;
  // rolling drag + aero drag, stronger off track
  const drag = (car.offTrack ? 1.9 : 0.55) + 0.0009 * speedAbs;
  car.speed -= car.speed * drag * dt;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
  if (car.speed < -90) car.speed = -90;
  if (Math.abs(car.speed) < 2 && input.throttle === 0) car.speed = 0;

  // --- velocity: forward speed plus a decaying lateral slide (drift) ---
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  const fwdSpeed = car.vx * fx + car.vy * fy;
  const latSpeed = -car.vx * fy + car.vy * fx;
  const grip = mods.grip * (car.offTrack ? 0.55 : 1) * (boosting ? 0.94 : 1);
  const newLat = latSpeed * Math.exp(-dt * (2.2 + grip * 6));
  const newFwd = fwdSpeed + (car.speed - fwdSpeed) * Math.min(1, dt * 8);
  car.vx = fx * newFwd - fy * newLat;
  car.vy = fy * newFwd + fx * newLat;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.drift = Math.min(1, Math.abs(newLat) / 140);
  car.smoke = car.drift > 0.45 && speedAbs > 120 ? 1 : Math.max(0, car.smoke - dt * 3);

  // --- wall scrape: push back inside the track edge, spark ---
  const after = nearestOnTrack(loop, car.x, car.y, car.lastIndex);
  const lat2 = lateralOffset(loop, after.index, car.x, car.y);
  const limit = halfW + 10;
  if (Math.abs(lat2) > limit) {
    const pts = loop.points;
    const a = pts[after.index];
    const b = pts[(after.index + 1) % pts.length];
    const hx = b.x - a.x;
    const hy = b.y - a.y;
    const len = Math.hypot(hx, hy) || 1;
    const nx = -hy / len;
    const ny = hx / len;
    const over = Math.abs(lat2) - limit;
    const s = Math.sign(lat2);
    car.x -= nx * s * over;
    car.y -= ny * s * over;
    // kill the velocity component into the wall
    const into = car.vx * nx * s + car.vy * ny * s;
    if (into > 0) {
      car.vx -= nx * s * into * 1.4;
      car.vy -= ny * s * into * 1.4;
    }
    car.speed *= 0.94;
    car.sparks = 1;
  } else {
    car.sparks = Math.max(0, car.sparks - dt * 4);
  }

  // --- lap / progress bookkeeping ---
  const prog = after.progress;
  const prevProg = car.progress;
  car.progress = prog;
  if (prevProg > loop.length * 0.75 && prog < loop.length * 0.25) {
    // crossed the start/finish line forward
    const lapTime = time - car.lapStart;
    if (car.lap > 1 || lapTime > 5) {
      if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
    }
    car.lap += 1;
    car.lapStart = time;
  } else if (prevProg < loop.length * 0.25 && prog > loop.length * 0.75) {
    // crossed backwards (spun around): undo a lap, never below 1
    car.lap = Math.max(1, car.lap - 1);
  }
  car.totalProgress = (car.lap - 1) * loop.length + prog;
  return car;
}

// Soft bumper-car separation between two cars (cheap circle push).
export function separateCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 34;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const swap = 0.5;
    const avx = a.vx;
    const avy = a.vy;
    a.vx = a.vx * (1 - swap) + b.vx * swap;
    a.vy = a.vy * (1 - swap) + b.vy * swap;
    b.vx = b.vx * (1 - swap) + avx * swap;
    b.vy = b.vy * (1 - swap) + avy * swap;
  }
}

// Nitro pickup pads: positions along the loop, refilled when driven over.
export function padPositions(track, count = 6) {
  const pads = [];
  for (let i = 0; i < count; i++) {
    const dist = (track.loop.length * (i + 0.5)) / count;
    pads.push(pointAt(track.loop, dist));
  }
  return pads;
}

export function carOnPad(car, pads) {
  for (const p of pads) {
    if (Math.hypot(car.x - p.x, car.y - p.y) < 70) return true;
  }
  return false;
}
