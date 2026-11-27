# Turkey Run — A Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/cos43/makefun-turkey-run-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/cos43/makefun-turkey-run-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original 2D escape game that runs offline from static files. You are the
turkey. Thanksgiving is coming, the farmer is right behind you with his
pitchfork, and the kitchen is full of hot ovens and carving knives. Run
**1,500 m** through the farmyard, the barn and the kitchen to the forest gate —
jump the fences and knives, dash through the ovens, slide under the low
branches, grab the corn, and do not stumble three times, or the farmer
catches you.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step.

| Key | Action |
| --- | --- |
| SPACE / ↑ / W | Jump (twice, mid-air) |
| ↓ / S | Slide under low branches |
| SHIFT / X | Dash (brief speed + no damage) |
| P | Pause |
| M | Sound on / off |
| R | Restart |
| Mouse / Enter | Menus and buttons |

## What is in the game

- **Runner** (`src/game.js`): title, play, pause and end screens, HUD with
  score, distance, lives, stage and dash meter, and a farmer who closes in
  on every stumble and falls back while you run clean.
- **World** (`src/world.js`): hazard and pickup spawning that quickens by
  stage, collisions, and the three stages — farmyard, barn, kitchen — on
  the way to the forest gate.
- **Art** (`src/art.js`): every picture drawn in code — the turkey, the
  farmer with his pitchfork, the glowing oven, carving knives, fences,
  rolling pumpkins, low branches, corn, feathers and pie, plus autumn skies,
  hills, trees and kitchen backdrops. No image files.
- **Sound** (`src/audio.js`): jump, corn, feather, hit, alarm, win and
  caught effects synthesized with Web Audio. No audio files.
- **Shots** (`shots.json`): the four screenshots are real renders of the
  game in headless Chromium — title, farmyard run, kitchen run, escaped —
  driven by the game's own `?shot=` autopilot at a fixed seed.

Locally verified: the autopilot escapes on seeds 1–5 (score ~15,100 at the
forest gate), so the 1,500 m run is winnable with clean play.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Screenshots

`screenshots/` holds real renders of the game running in headless Chromium:
`1-start.jpg` (cover: title screen), `2-play.jpg` (farmyard run, farmer
closing in), `3-kitchen.jpg` (kitchen run, oven ahead) and `4-escaped.jpg`
(the escaped end screen at 1,500 m).

---

<sub>Entered on [make.fun](https://make.fun/?ref=nq5k38br&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
