// Weather and light: rain streaks, night darkness with a headlight
// cone, dusk warmth. All drawn on the canvas after the world, so the
// effect never hides the HUD.

export function makeWeather(kind) {
  // Deterministic rain drops so a staged screenshot is reproducible.
  const drops = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    drops.push({ x: rnd(), y: rnd(), len: 14 + rnd() * 18, speed: 500 + rnd() * 300 });
  }
  return { kind, drops, time: 0 };
}

export function stepWeather(weather, dt) {
  weather.time += dt;
  for (const d of weather.drops) {
    d.y += (d.speed * dt) / 720;
    d.x -= (d.speed * dt * 0.18) / 1280;
    if (d.y > 1) { d.y -= 1; d.x += 0.3; }
    if (d.x < 0) d.x += 1;
  }
}

// Full-screen weather overlay. `view` is { w, h } in screen pixels,
// `player` is the player car in world coords, `toScreen` converts.
export function drawWeather(ctx, weather, view, player, toScreen) {
  if (weather.kind === 'rain') {
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of weather.drops) {
      const x = d.x * view.w;
      const y = d.y * view.h;
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.25, y + d.len);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(120, 150, 200, 0.08)';
    ctx.fillRect(0, 0, view.w, view.h);
  } else if (weather.kind === 'night') {
    // Darkness with a lit cone ahead of the player car.
    const p = toScreen(player.x, player.y);
    const g = ctx.createRadialGradient(p.x, p.y, 60, p.x, p.y, 520);
    g.addColorStop(0, 'rgba(4, 6, 18, 0)');
    g.addColorStop(0.55, 'rgba(4, 6, 18, 0.42)');
    g.addColorStop(1, 'rgba(4, 6, 18, 0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  } else if (weather.kind === 'dusk') {
    const g = ctx.createLinearGradient(0, 0, 0, view.h);
    g.addColorStop(0, 'rgba(255, 120, 40, 0.05)');
    g.addColorStop(1, 'rgba(255, 80, 20, 0.14)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

// Human label for the weather, shown on the track card and HUD.
export function weatherLabel(kind) {
  return { sun: 'Sunny', rain: 'Rain', night: 'Night', dusk: 'Dusk' }[kind] || kind;
}
