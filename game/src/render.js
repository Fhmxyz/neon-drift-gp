// World rendering: ground, track ribbon, kerbs, start line, nitro pads
// and the cars themselves. Everything is drawn in world coordinates
// after the caller has applied the camera transform.
import { BODY_STYLES } from './cars.js';
import { pointAt } from './trackmath.js';

function traceLoop(ctx, loop) {
  const pts = loop.points;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

export function drawGround(ctx, track, view) {
  // Checkerboard ground so speed reads even off the asphalt.
  const size = 240;
  const x0 = Math.floor(view.x / size) * size;
  const y0 = Math.floor(view.y / size) * size;
  for (let x = x0; x < view.x + view.w; x += size) {
    for (let y = y0; y < view.y + view.h; y += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? track.ground : track.groundAlt;
      ctx.fillRect(x, y, size, size);
    }
  }
  if (track.weather === 'night') {
    // City blocks: glowing windows along the grid.
    ctx.fillStyle = 'rgba(53, 240, 255, 0.10)';
    for (let x = x0; x < view.x + view.w; x += 240) {
      for (let y = y0; y < view.y + view.h; y += 240) {
        if (((x / 240) * 7 + (y / 240) * 13) % 5 === 0) ctx.fillRect(x + 40, y + 40, 120, 90);
      }
    }
  }
}

export function drawTrack(ctx, track, time) {
  const loop = track.loop;
  const w = track.width;

  // Asphalt ribbon.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = track.asphalt;
  ctx.lineWidth = w;
  traceLoop(ctx, loop);
  ctx.stroke();

  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.setLineDash([34, 46]);
  traceLoop(ctx, loop);
  ctx.stroke();
  ctx.setLineDash([]);

  // Edge lines.
  ctx.strokeStyle = track.edge;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  const pts = loop.points;
  for (let pass = -1; pass <= 1; pass += 2) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const hx = b.x - a.x;
      const hy = b.y - a.y;
      const len = Math.hypot(hx, hy) || 1;
      const nx = -hy / len;
      const ny = hx / len;
      ctx.lineTo(a.x + nx * pass * (w / 2 - 4), a.y + ny * pass * (w / 2 - 4));
    }
    ctx.closePath();
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  drawStartLine(ctx, track);
}

function drawStartLine(ctx, track) {
  const p = pointAt(track.loop, 0);
  const w = track.width;
  const nx = -Math.sin(p.heading);
  const ny = Math.cos(p.heading);
  const cell = w / 8;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  for (let r = -1; r <= 1; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f5f5f5';
      ctx.fillRect(-14 + r * 14, -w / 2 + c * cell, 14, cell);
    }
  }
  ctx.restore();
  // "FINISH" painted on the asphalt just past the line.
  ctx.save();
  ctx.translate(p.x + Math.cos(p.heading) * 70, p.y + Math.sin(p.heading) * 70);
  ctx.rotate(p.heading);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', 0, 9);
  ctx.restore();
}

export function drawPads(ctx, pads, time) {
  const pulse = 0.55 + Math.sin(time * 4) * 0.25;
  for (const pad of pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.heading);
    ctx.fillStyle = `rgba(53, 240, 255, ${pulse})`;
    ctx.fillRect(-34, -26, 68, 52);
    ctx.fillStyle = 'rgba(10, 20, 30, 0.85)';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N2O', 0, 7);
    ctx.restore();
  }
}

// One car, drawn top-down. Silhouette comes from its body style:
// nose/tail taper, cabin size and spoiler make each car read apart.
export function drawCar(ctx, car, isPlayer, time) {
  const style = BODY_STYLES[car.def.style];
  const L = 46;
  const W = 24;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  if (car.offTrack) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.62, W * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 3, L * 0.55, W * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: tapered polygon, nose to the right.
  const noseW = (W / 2) * style.nose;
  const tailW = (W / 2) * style.tail;
  ctx.fillStyle = car.def.color;
  ctx.beginPath();
  ctx.moveTo(L / 2, 0);
  ctx.lineTo(L * 0.28, -noseW);
  ctx.lineTo(-L * 0.32, -tailW);
  ctx.lineTo(-L / 2, -tailW * 0.8);
  ctx.lineTo(-L / 2, tailW * 0.8);
  ctx.lineTo(-L * 0.32, tailW);
  ctx.lineTo(L * 0.28, noseW);
  ctx.closePath();
  ctx.fill();
  // Cabin / canopy.
  ctx.fillStyle = car.def.trim;
  const cab = style.cabin;
  ctx.beginPath();
  ctx.ellipse(-L * 0.05, 0, L * 0.22 * cab + 6, W * 0.3 * cab + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Windshield glint.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(L * 0.14, 0, 5, W * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spoiler.
  if (style.spoiler) {
    ctx.fillStyle = car.def.trim;
    ctx.fillRect(-L / 2 - 2, -W / 2 + 1, 5, W - 2);
  }
  // Headlights (two dots at the nose) — visible at night.
  ctx.fillStyle = '#fff8c0';
  ctx.beginPath();
  ctx.arc(L / 2 - 2, -W * 0.28, 2.2, 0, Math.PI * 2);
  ctx.arc(L / 2 - 2, W * 0.28, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Player marker: gold ring + chevron so the eye finds "you".
  if (isPlayer) {
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.moveTo(0, -W - 12);
    ctx.lineTo(-7, -W - 22);
    ctx.lineTo(7, -W - 22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Position pips above each rival, so the pack order reads mid-race.
// `lift` staggers stacked tags when cars bunch up in a corner.
export function drawNameTag(ctx, car, position, lift = 0) {
  ctx.save();
  ctx.translate(car.x, car.y - 34 - lift);
  ctx.fillStyle = 'rgba(8, 10, 16, 0.75)';
  const label = `${position} · ${car.def.name}`;
  ctx.font = 'bold 13px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 12;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -11, w, 20, 6);
  ctx.fill();
  ctx.fillStyle = car.def.color;
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 4);
  ctx.restore();
}
