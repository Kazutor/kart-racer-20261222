# Comet Canyon Kart Club — 8 karts, 3 laps, 6 items, 12 boost pads, drift boost, checkered finish

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Kazutor/kart-racer-20261222/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Kazutor/kart-racer-20261222/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty [best-kart-racer-game-20261222-1600](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

A complete original kart racer at golden hour in a desert canyon: a dark asphalt ribbon
with red-and-white kerbs on warm sand, red-rock mesas, saguaro cacti, lantern poles, a
grandstand, and a checkered finish under a FINISH arch — every pixel drawn in code on a
1280×720 canvas, no external assets, no network requests.

## The race

- **8 karts on a numbered starting grid** — you (teal, "YOU" marker) against 7 named AI
  rivals (Pico, Juniper, Oro, Velvet, Biscuit, Nova, Pepper) with distinct colours,
  helmets, racing lines and mild rubber-banding.
- **3 laps** with a huge LAP counter, live POS 1–8, race timer, best lap, track minimap
  with all 8 karts, and a live standings tower.
- **6 pick-up items** from glowing `?` crates (5 crate rows × 3): Turbo Chili boost,
  Bubble Shield, Tumbleweed trap, Dust Devil (spins the kart ahead), Golden Spur
  (boost + invincible), Comet Magnet. Item odds shift with your position — leaders get
  defence, the back of the pack gets speed.
- **12 boost pads**, **drift boost** (hold SHIFT through a corner, release for flame),
  off-track sand slowdown with dust, kart-vs-kart bumps, spin-outs, wrong-way warning,
  countdown start, pause (P), mute (M), restart (R), synthesized WebAudio SFX, and a
  full 8-kart standings screen when you cross the checkered finish.

Controls: WASD / arrow keys drive, SPACE (or click) uses the held item, SHIFT drifts,
ENTER starts, P pauses, M mutes, R restarts.

## Run it

- Play: serve `game/` with any static server, or `node serve.ts` then open
  http://localhost:8080. No build step, no network requests, no external assets.
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` plus copies of
  `game/` and `screenshots/`.

## Layout

- `game/index.html` + `game/src/{config,world,render,audio,main}.js` — the game
  (config = track/racers/items, world = spline + physics + AI + laps, render = all
  code-drawn art and HUD).
- `screenshots/` — 4 real renders (cover, start grid, play, end), deterministic via `?shot=`.
- `main.ts` / `serve.ts` — hand-in program and local static server (Node 22).
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
