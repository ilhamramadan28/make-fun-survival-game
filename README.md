# Emberfall Vale — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ilhamramadan28/make-fun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ilhamramadan28/make-fun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberfall Vale** is a complete, original 2D survival game that plays offline
in a desktop browser from its own static files. You are a hooded survivor in
a green vale: chop trees, mine stone, pick berries, and raise a campfire
before nightfall — because after dark the wolves hunt.

## How it plays

- **Gather** — hold `E` near a tree (wood), a rock (stone) or a berry bush
  (berries + fibre).
- **Build** — `1` campfire (5 wood + 3 stone, light + healing, wolves keep
  clear), `2` torch (2 wood + 1 fibre), `3` palisade (4 wood, blocks
  wolves); `F` places the selected build.
- **Fight** — `Space` swings the axe. A wolf falls in three hits and drops
  meat and a pelt.
- **Eat** — `Q` eats a berry (+12 hunger), `R` eats roast wolf meat
  (+30 hunger, +6 health). Hunger drains; at zero, health drains.
- **Survive** — a full day/night cycle, dusk warnings, rain, and a day
  counter. `C` opens the craft panel, `M` mutes.

## Structure

- `game/index.html` + `game/style.css` — the page
- `game/src/config.js` — every tuning number in one place
- `game/src/world.js` — terrain, resources, the day/night clock, weather
- `game/src/player.js` — movement, gathering, fighting, eating, inventory
- `game/src/enemies.js` — the wolf pack: hunting, fire fear, wall blocking
- `game/src/crafting.js` — recipes, affordability, toasts, the craft panel
- `game/src/render.js` — canvas drawing, firelight at night, the HUD
- `game/src/audio.js` — WebAudio synth sounds, no audio files
- `game/src/shots.js` — the `?shot=` scenes (autopilot plays the real rules)
- `game/src/main.js` — the game loop and input
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library

## Play it

Serve `game/` with any static server and open `index.html`, or run the
screenshots' scenes directly: `index.html?shot=day|night|build|storm`.

Built for the [make.fun](https://make.fun/?ref=wa8qfxzr) best survival game
bounty.
