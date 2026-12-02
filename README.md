# Neon Drift GP

![Make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)
![Rank](https://make.fun/badge/best-racing-game-20261202-2000/Fhmxyz/neon-drift-gp/rank.svg)
![Reward](https://make.fun/badge/best-racing-game-20261202-2000/Fhmxyz/neon-drift-gp/reward.svg)

[Neon Drift GP on make.fun](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down arcade racer built for the make.fun best racing game bounty.
Pick a circuit, race 3 laps against five rivals, earn credits, and spend
them in the garage on engine, tires and boost upgrades.

## The game

- **5 original circuits**, each with its own shape, surface feel and
  weather: Coral Coast (sunny hairpins), Neon Grid (night city),
  Summit Pass (rainy switchbacks), Dune Sweep (dusk sweepers),
  Jungle S (rainy S-curves).
- **6 interacting systems**: credits economy + garage upgrades, nitro
  boost with on-track N2O pads, weather (rain cuts grip, night narrows
  the view), 5 AI rivals with rubber-banding, lap timing with best lap
  and live position, and off-track slowdown with scrape sparks and
  drift smoke.
- **HUD**: lap counter, speed in km/h, live position, race timer,
  best lap, nitro meter and a minimap. Countdown start (3-2-1-GO) and a
  checkered finish line that ends the race with results and credits.
- **Controls**: W/A/S/D or arrow keys to drive, SHIFT for nitro,
  R to restart, Esc for the menu. Mouse for menus and the garage.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: plain static files under `game/`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Structure

- `game/src/main.js` — game loop, states, input, camera
- `game/src/tracks.js` — the five circuits
- `game/src/trackmath.js` — spline sampling, progress queries
- `game/src/cars.js` — car roster and silhouettes
- `game/src/physics.js` — arcade driving, drift, walls, laps
- `game/src/ai.js` — rival driving and rubber-banding
- `game/src/economy.js` — credits and garage upgrades
- `game/src/weather.js` — rain, night, dusk
- `game/src/render.js` — world and car drawing
- `game/src/hud.js` — HUD, menu and results screens
- `game/src/particles.js` — sparks, smoke, flames, confetti
