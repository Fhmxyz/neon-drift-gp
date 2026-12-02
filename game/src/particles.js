// Particles: wall-scrape sparks, drift smoke, nitro flames and the
// finish confetti. Tiny, pooled, no allocations in the hot loop.

export function makeParticles() {
  return { list: [] };
}

export function spawnSparks(p, x, y, heading) {
  for (let i = 0; i < 6; i++) {
    const a = heading + Math.PI + (Math.random() - 0.5) * 1.6;
    const sp = 120 + Math.random() * 220;
    p.list.push({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.2, max: 0.55, size: 2 + Math.random() * 2,
    });
  }
}

export function spawnSmoke(p, x, y) {
  if (p.list.length > 220) return;
  p.list.push({
    kind: 'smoke', x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 14,
    vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20,
    life: 0.7, max: 0.7, size: 6 + Math.random() * 8,
  });
}

export function spawnFlame(p, x, y, heading) {
  if (p.list.length > 220) return;
  const bx = x - Math.cos(heading) * 26;
  const by = y - Math.sin(heading) * 26;
  p.list.push({
    kind: 'flame', x: bx, y: by, vx: -Math.cos(heading) * 90, vy: -Math.sin(heading) * 90,
    life: 0.28, max: 0.28, size: 7 + Math.random() * 5,
  });
}

export function spawnConfetti(p, x, y) {
  const colors = ['#ffcf3f', '#ff3b5b', '#35f0ff', '#7dff5e', '#b98cff'];
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 240;
    p.list.push({
      kind: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      life: 1.4 + Math.random(), max: 2.4, size: 3 + Math.random() * 4,
      color: colors[i % colors.length],
    });
  }
}

export function stepParticles(p, dt) {
  for (let i = p.list.length - 1; i >= 0; i--) {
    const q = p.list[i];
    q.life -= dt;
    if (q.life <= 0) { p.list.splice(i, 1); continue; }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.kind === 'smoke') { q.size += dt * 22; q.vx *= 0.98; q.vy *= 0.98; }
    if (q.kind === 'confetti') q.vy += 260 * dt;
    if (q.kind === 'spark') { q.vx *= 0.96; q.vy *= 0.96; }
  }
}

export function drawParticles(ctx, p) {
  for (const q of p.list) {
    const t = q.life / q.max;
    if (q.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 214, 90, ${t})`;
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    } else if (q.kind === 'smoke') {
      ctx.fillStyle = `rgba(210, 210, 215, ${t * 0.35})`;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (q.kind === 'flame') {
      ctx.fillStyle = `rgba(255, ${140 + Math.floor(80 * t)}, 40, ${t})`;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size * t, 0, Math.PI * 2);
      ctx.fill();
    } else if (q.kind === 'confetti') {
      ctx.fillStyle = q.color;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size * 0.6);
      ctx.globalAlpha = 1;
    }
  }
}
