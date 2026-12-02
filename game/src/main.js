// Neon Drift GP — game loop, states, input, camera and screenshot staging.
// States: menu → countdown → race → results → menu.
import { TRACKS, trackById } from './tracks.js';
import { PLAYER_DEF, RIVAL_DEFS } from './cars.js';
import { makeCarState, stepCar, separateCars, padPositions, carOnPad } from './physics.js';
import { aiInput, racePositions } from './ai.js';
import { newGarage, creditsForFinish, buyUpgrade, playerMods, rivalMods } from './economy.js';
import { makeWeather, stepWeather, drawWeather } from './weather.js';
import { makeParticles, spawnSparks, spawnSmoke, spawnFlame, spawnConfetti, stepParticles, drawParticles } from './particles.js';
import { drawGround, drawTrack, drawPads, drawCar, drawNameTag } from './render.js';
import { drawHud, drawCountdown, drawMenu, drawResults } from './hud.js';

const TOTAL_LAPS = 3;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const garage = newGarage();
const particles = makeParticles();

const params = new URLSearchParams(location.search);
const staged = params.get('stage') || null; // e.g. ?stage=race&track=coral-coast&at=0.32

let view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// --- input ---------------------------------------------------------------
const keys = new Set();
let buttons = [];
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.key === 'Escape' && (state.mode === 'race' || state.mode === 'results' || state.mode === 'countdown')) toMenu();
  if ((e.key === 'r' || e.key === 'R') && state.mode === 'race') startRace(state.track);
  if (e.key === 'Enter' && state.mode === 'menu') startRace(TRACKS[state.selected]);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
});

function handleButton(id) {
  if (id.startsWith('track:')) {
    state.selected = Number(id.slice(6));
  } else if (id.startsWith('buy:')) {
    buyUpgrade(garage, id.slice(4));
  } else if (id === 'race') {
    startRace(TRACKS[state.selected]);
  } else if (id === 'continue') {
    toMenu();
  }
}

// --- state ---------------------------------------------------------------
let state = { mode: 'menu', selected: 0, track: TRACKS[0] };
let race = null;

function toMenu() {
  race = null;
  state = { mode: 'menu', selected: state.selected || 0, track: TRACKS[state.selected || 0] };
  statusEl.textContent = 'Neon Drift GP menu. Pick a circuit and start the race.';
}

function startRace(track, opts = {}) {
  const cars = [];
  const grid = [PLAYER_DEF, ...RIVAL_DEFS];
  // Player starts at the back of the grid (slot 5) so the first
  // corners are a fight through the pack.
  const order = [RIVAL_DEFS[0], RIVAL_DEFS[1], RIVAL_DEFS[2], RIVAL_DEFS[3], RIVAL_DEFS[4], PLAYER_DEF];
  order.forEach((def, slot) => {
    cars.push(makeCarState(def, track, slot, 0));
  });
  const player = cars.find((c) => c.def.id === 'player');
  race = {
    track,
    cars,
    player,
    positions: racePositions(cars),
    time: 0,
    totalLaps: TOTAL_LAPS,
    pads: padPositions(track, 6),
    weather: makeWeather(track.weather),
    countdown: 3.6,
    countStep: -1,
    finishedAt: null,
    result: null,
    cameraZoom: opts.zoom || 0.85,
    autopilot: !!opts.autopilot,
  };
  // Staging: drop the field mid-race for screenshots.
  if (opts.at != null) {
    const target = track.loop.length * opts.at;
    for (const car of cars) {
      const slot = cars.indexOf(car);
      const start = pointAtOffset(track, target - slot * 40);
      car.x = start.x;
      car.y = start.y;
      car.heading = start.heading;
      car.speed = 210 + (slot % 3) * 20;
      car.vx = Math.cos(start.heading) * car.speed;
      car.vy = Math.sin(start.heading) * car.speed;
      car.lap = opts.lap || 2;
      car.lapStart = 0;
      car.totalProgress = (car.lap - 1) * track.loop.length + target - slot * 40;
      car.progress = target - slot * 40;
      car.lastIndex = nearestIndex(track, car.x, car.y);
    }
    race.countdown = 0;
    race.countStep = 0;
    race.time = 64.2;
    race.autopilot = true;
  }
  state = { mode: race.countdown > 0 ? 'countdown' : 'race', selected: state.selected || 0, track };
  statusEl.textContent = `${track.name}: ${TOTAL_LAPS} laps, ${race.cars.length} cars.`;
}

function pointAtOffset(track, dist) {
  const loop = track.loop;
  const total = loop.length;
  let d = ((dist % total) + total) % total;
  const cum = loop.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid; else hi = mid;
  }
  const pts = loop.points;
  const a = pts[lo % pts.length];
  const b = pts[(lo + 1) % pts.length];
  const seg = cum[lo + 1] - cum[lo] || 1;
  const t = (d - cum[lo]) / seg;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, heading: Math.atan2(b.y - a.y, b.x - a.x) };
}

function nearestIndex(track, x, y) {
  const pts = track.loop.points;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

// --- per-frame update ------------------------------------------------------
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function playerInput() {
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  return {
    throttle: up ? 1 : down ? -1 : 0,
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    nitro: keys.has('shift'),
  };
}

function update(dt) {
  if (state.mode === 'countdown' || state.mode === 'race') {
    if (state.mode === 'countdown') {
      race.countdown -= dt;
      const step = race.countdown > 2.6 ? 3 : race.countdown > 1.6 ? 2 : race.countdown > 0.6 ? 1 : 0;
      race.countStep = step;
      if (race.countdown <= 0) state.mode = 'race';
    } else {
      race.time += dt;
    }
    const racing = state.mode === 'race';
    const pMods = playerMods(garage, race.track);
    for (const car of race.cars) {
      if (car.finished) continue;
      const isPlayer = car === race.player;
      let input;
      if (isPlayer && !race.autopilot) input = racing ? playerInput() : { throttle: 0, steer: 0, nitro: false };
      else input = racing ? aiInput(car, race.track, race.player, dt, race.time) : { throttle: 0, steer: 0, nitro: false };
      const mods = isPlayer ? pMods : rivalMods(car.def, race.track, input.band || 0);
      if (input.nitro && isPlayer) mods.top *= pMods.nitroPower * 0.28 + 1 - 0.28; // boost scales with upgrade
      stepCar(car, input, mods, race.track, dt, race.time);
      if (carOnPad(car, race.pads)) car.nitro = 1;
      if (car.sparks > 0.5) spawnSparks(particles, car.x, car.y, car.heading);
      if (car.smoke > 0) spawnSmoke(particles, car.x - Math.cos(car.heading) * 20, car.y - Math.sin(car.heading) * 20);
      if (car.boosting) spawnFlame(particles, car.x, car.y, car.heading);
      if (car.lap > TOTAL_LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = race.time;
      }
    }
    // Bumper-car separation, player included.
    for (let i = 0; i < race.cars.length; i++) {
      for (let j = i + 1; j < race.cars.length; j++) separateCars(race.cars[i], race.cars[j]);
    }
    race.positions = racePositions(race.cars);
    stepParticles(particles, dt);
    stepWeather(race.weather, dt);

    // Player finished: celebrate, then results.
    if (race.player.finished && !race.finishedAt) {
      race.finishedAt = race.time;
      spawnConfetti(particles, race.player.x, race.player.y);
      const pos = race.positions.get(race.player);
      const credits = creditsForFinish(pos, race.player.bestLap, 95);
      garage.credits += credits;
      garage.racesRun += 1;
      if (pos === 1) garage.racesWon += 1;
      const standings = [...race.cars]
        .sort((a, b) => b.totalProgress - a.totalProgress)
        .map((c, i) => ({ position: i + 1, name: c.def.id === 'player' ? 'You' : c.def.name, bestLap: c.bestLap }));
      race.result = { position: pos, track: race.track, bestLap: race.player.bestLap, time: race.player.finishTime, credits, standings };
    }
    if (race.finishedAt && race.time - race.finishedAt > 2.2) {
      state.mode = 'results';
      statusEl.textContent = `Finished ${race.result.position === 1 ? 'first' : 'in position ' + race.result.position}. ${race.result.credits} credits earned.`;
    }
  }
}

// --- render ---------------------------------------------------------------
function draw() {
  ctx.clearRect(0, 0, view.w, view.h);
  if (state.mode === 'menu') {
    buttons = drawMenu(ctx, view, garage, state.selected);
    return;
  }
  const raceRef = race;
  const player = raceRef.player;
  // Camera: follow the player, slight look-ahead, zoom per state.
  const zoom = raceRef.cameraZoom;
  const look = 0.18;
  const cx = player.x + player.vx * look;
  const cy = player.y + player.vy * look;
  const camX = cx - view.w / (2 * zoom);
  const camY = cy - view.h / (2 * zoom);
  const toScreen = (x, y) => ({ x: (x - camX) * zoom, y: (y - camY) * zoom });

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  drawGround(ctx, raceRef.track, { x: camX, y: camY, w: view.w / zoom, h: view.h / zoom });
  drawTrack(ctx, raceRef.track, raceRef.time);
  drawPads(ctx, raceRef.pads, raceRef.time);
  // Cars sorted so the player draws on top.
  const ordered = [...raceRef.cars].sort((a, b) => (a === player ? 1 : 0) - (b === player ? 1 : 0));
  for (const car of ordered) drawCar(ctx, car, car === player, raceRef.time);
  for (const car of raceRef.cars) {
    if (car !== player) drawNameTag(ctx, car, raceRef.positions.get(car), (raceRef.cars.indexOf(car) % 3) * 18);
  }
  drawParticles(ctx, particles);
  ctx.restore();

  drawWeather(ctx, raceRef.weather, view, player, toScreen);
  if (state.mode === 'countdown') {
    drawCountdown(ctx, view, Math.max(0, raceRef.countStep));
  } else if (state.mode === 'race') {
    drawHud(ctx, view, raceRef);
    if (raceRef.finishedAt) {
      ctx.fillStyle = '#7dff5e';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINISH!', view.w / 2, view.h / 2 - 40);
    }
  } else if (state.mode === 'results' && raceRef.result) {
    buttons = drawResults(ctx, view, raceRef.result);
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 5) {
    update(STEP);
    acc -= STEP;
    n++;
  }
  draw();
  requestAnimationFrame(frame);
}

// --- staging for screenshots (?stage=race&track=...&at=...&zoom=...) ------
if (staged === 'race') {
  const track = trackById(params.get('track') || 'coral-coast');
  const at = Number(params.get('at') || '0.32');
  const zoom = Number(params.get('zoom') || '0.55');
  const lap = Number(params.get('lap') || '2');
  startRace(track, { at, zoom, lap, autopilot: true });
} else if (staged === 'menu') {
  toMenu();
}

// Test hook for Playwright: state the automation can read.
window.__NDG = {
  get mode() { return state.mode; },
  get playerLap() { return race ? race.player.lap : 0; },
  get playerPosition() { return race ? race.positions.get(race.player) : 0; },
  get playerSpeed() { return race ? Math.abs(race.player.speed) : 0; },
  get playerHeading() { return race ? race.player.heading : 0; },
  get raceTime() { return race ? race.time : 0; },
  get credits() { return garage.credits; },
  startRace: (id) => startRace(trackById(id)),
  toMenu,
};

requestAnimationFrame(frame);
