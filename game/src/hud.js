// HUD, menu and results screens. All canvas-drawn so the screenshots
// show the real interface; buttons are hit-tested in main.js against
// the rects these functions return.
import { TRACKS } from './tracks.js';
import { weatherLabel } from './weather.js';
import { UPGRADES } from './economy.js';

const FONT = 'system-ui, -apple-system, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(8, 10, 18, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th'][n - 1] || `${n}th`;
}

function fmtTime(s) {
  if (!isFinite(s) || s <= 0) return '--:--.--';
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${m}:${sec.toFixed(2).padStart(5, '0')}`;
}

export { fmtTime, ordinal };

// --- in-race HUD -------------------------------------------------------
export function drawHud(ctx, view, race) {
  const player = race.cars[0];
  const pos = race.positions.get(player) || 1;
  const kmh = Math.round(Math.abs(player.speed) * 0.9);
  const lap = Math.min(player.lap, race.totalLaps);

  // Top-left: lap + position.
  panel(ctx, 14, 12, 210, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${lap}/${race.totalLaps}`, 28, 44);
  ctx.fillStyle = player.def.color;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(ordinal(pos), 28, 72);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`of ${race.cars.length}`, 92, 72);

  // Top-centre: race timer + best lap.
  panel(ctx, view.w / 2 - 130, 12, 260, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(fmtTime(race.time), view.w / 2, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`BEST ${fmtTime(player.bestLap)}`, view.w / 2, 72);

  // Top-right: speed + boost meter.
  panel(ctx, view.w - 224, 12, 210, 88);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${kmh}`, view.w - 84, 48);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('km/h', view.w - 40, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.roundRect(view.w - 210, 60, 182, 12, 6);
  ctx.fill();
  ctx.fillStyle = player.boosting ? '#ff9d2e' : '#35f0ff';
  const bw = 182 * Math.max(0, player.nitro);
  if (bw > 2) {
    ctx.beginPath();
    ctx.roundRect(view.w - 210, 60, bw, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('NITRO [SHIFT]', view.w - 210, 90);

  drawMinimap(ctx, view, race);
  if (player.offTrack) {
    ctx.fillStyle = '#ffcf3f';
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — SLOWING', view.w / 2, view.h - 96);
  }
}

function drawMinimap(ctx, view, race) {
  const track = race.track;
  const size = 150;
  const x = view.w - size - 14;
  const y = view.h - size - 14;
  panel(ctx, x - 6, y - 6, size + 12, size + 12, 0.7);
  const pts = track.loop.points;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const s = (size - 16) / Math.max(maxX - minX, maxY - minY);
  const ox = x + 8 - minX * s;
  const oy = y + 8 - minY * s;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pts[0].x * s + ox, pts[0].y * s + oy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * s + ox, pts[i].y * s + oy);
  ctx.closePath();
  ctx.stroke();
  for (const car of race.cars) {
    const isPlayer = car === race.cars[0];
    ctx.fillStyle = isPlayer ? '#ffffff' : car.def.color;
    ctx.beginPath();
    ctx.arc(car.x * s + ox, car.y * s + oy, isPlayer ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (isPlayer) {
      ctx.strokeStyle = '#ffcf3f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(car.x * s + ox, car.y * s + oy, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// --- countdown ---------------------------------------------------------
export function drawCountdown(ctx, view, step) {
  const label = step === 0 ? 'GO!' : String(step);
  ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.fillStyle = step === 0 ? '#7dff5e' : '#ffcf3f';
  ctx.font = `bold 120px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, view.w / 2, view.h / 2 + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Hold W / ↑ to launch — SHIFT for nitro', view.w / 2, view.h / 2 + 92);
}

// --- menu ---------------------------------------------------------------
export function drawMenu(ctx, view, garage, selected) {
  const buttons = [];
  ctx.fillStyle = '#0b0e1a';
  ctx.fillRect(0, 0, view.w, view.h);
  // Neon title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('NEON DRIFT GP', view.w / 2, 92);
  ctx.fillStyle = '#35f0ff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('FIVE CIRCUITS · FIVE RIVALS · ONE CHAMPION', view.w / 2, 124);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `17px ${FONT}`;
  ctx.fillText(`Credits: ${garage.credits}   ·   Races: ${garage.racesRun}   ·   Wins: ${garage.racesWon}`, view.w / 2, 156);

  // Track cards.
  const cardW = 218;
  const cardH = 164;
  const gap = 16;
  const totalW = TRACKS.length * cardW + (TRACKS.length - 1) * gap;
  let x = (view.w - totalW) / 2;
  const y = 190;
  TRACKS.forEach((t, i) => {
    const sel = i === selected;
    ctx.fillStyle = sel ? 'rgba(255, 207, 63, 0.22)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 12);
    ctx.fill();
    ctx.strokeStyle = sel ? '#ffcf3f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = sel ? 3 : 1;
    ctx.stroke();
    // Mini track shape.
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    const pts = t.loop.points;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const s = Math.min((cardW - 40) / (maxX - minX), 62 / (maxY - minY));
    const ox = x + cardW / 2 - ((minX + maxX) / 2) * s;
    const oy = y + 44 - ((minY + maxY) / 2) * s;
    ctx.moveTo(pts[0].x * s + ox, pts[0].y * s + oy);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x * s + ox, pts[k].y * s + oy);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(t.name, x + cardW / 2, y + 116);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText(t.tagline, x + cardW / 2, y + 138);
    ctx.fillText(`${weatherLabel(t.weather)} · ${t.lengthMetres} m`, x + cardW / 2, y + 156);
    buttons.push({ id: `track:${i}`, x, y, w: cardW, h: cardH });
    x += cardW + gap;
  });

  // Garage: upgrades.
  const gy = 388;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('GARAGE — spend credits on upgrades', view.w / 2, gy);
  let ux = view.w / 2 - (UPGRADES.length * 250) / 2;
  UPGRADES.forEach((u) => {
    const level = garage.levels[u.id] || 0;
    const cost = level >= u.max ? null : u.cost[level];
    panel(ctx, ux, gy + 16, 234, 76, 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${u.name}  ${'●'.repeat(level)}${'○'.repeat(u.max - level)}`, ux + 14, gy + 44);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText(u.desc, ux + 14, gy + 66);
    const label = cost === null ? 'MAXED' : `BUY ${cost} cr`;
    ctx.fillStyle = cost !== null && garage.credits >= cost ? '#7dff5e' : 'rgba(255,255,255,0.4)';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(label, ux + 14, gy + 88);
    buttons.push({ id: `buy:${u.id}`, x: ux, y: gy + 16, w: 234, h: 76 });
    ux += 250;
  });

  // Race button.
  const bw = 300;
  const bh = 64;
  const bx = view.w / 2 - bw / 2;
  const by = 516;
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#14141c';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('▶  START RACE', view.w / 2, by + 42);
  buttons.push({ id: 'race', x: bx, y: by, w: bw, h: bh });

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Drive: W A S D or Arrow keys · Nitro: SHIFT · Brake: S / ↓ · R: restart · Esc: menu', view.w / 2, by + 96);
  return buttons;
}

// --- results -------------------------------------------------------------
export function drawResults(ctx, view, result) {
  const buttons = [];
  ctx.fillStyle = 'rgba(8, 10, 18, 0.88)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = result.position === 1 ? '#ffcf3f' : '#ffffff';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(result.position === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(result.position)}`, view.w / 2, 130);
  ctx.fillStyle = '#35f0ff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`${result.track.name}  ·  ${weatherLabel(result.track.weather)}`, view.w / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`Best lap ${fmtTime(result.bestLap)}   ·   Race ${fmtTime(result.time)}`, view.w / 2, 208);
  ctx.fillStyle = '#7dff5e';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`+${result.credits} credits earned`, view.w / 2, 248);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `18px ${FONT}`;
  result.standings.forEach((row, i) => {
    ctx.fillText(`${ordinal(row.position)}  ${row.name}   ${row.bestLap > 0 ? fmtTime(row.bestLap) : '—'}`, view.w / 2, 292 + i * 28);
  });
  const bw = 300;
  const bh = 60;
  const bx = view.w / 2 - bw / 2;
  const by = 292 + result.standings.length * 28 + 24;
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#14141c';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('CONTINUE', view.w / 2, by + 39);
  buttons.push({ id: 'continue', x: bx, y: by, w: bw, h: bh });
  return buttons;
}
