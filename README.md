[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jason18967221995-code/double-take-harbor-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jason18967221995-code/double-take-harbor-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# Double Take Harbor · 双生港湾

A spot-the-difference game set in a little harbor that is painted twice — once
true, once with a few details quietly changed. Find every difference across
three hours of the harbor day: **晨光码头 Morning Dock** (5 differences),
**午后集市 Afternoon Market** (7) and **黄昏灯塔 Dusk Lighthouse** (9, with a
lighthouse beam, a crescent moon and a shooting star to catch).

## How to play

- Click **either picture** to mark a difference. Found differences get a teal
  ring and check badge on both pictures; the big counter shows how many remain.
- Consecutive finds build a **combo** （连击） worth bonus points. A wrong click
  costs 25 points and breaks the combo.
- **提示 Hint** (button or `H`) pulses a ring around one remaining difference
  for 40 points; you get three per level.
- Beat the par time for a time bonus and up to three stars per level.
- Keyboard: arrow keys move a crosshair, `Space` marks, `M` toggles the
  magnifier lens, `P` pauses, `R` restarts the level, `Enter` advances.

The harbor is drawn procedurally on canvas — bobbing sailboat and fishing boat,
drifting clouds, flapping gulls, a jumping fish, market stalls, a crane and the
lighthouse — with synthesized WebAudio sound effects. No images, no libraries,
no network: the whole game is the static files under `game/`.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in (copies `game/` and `screenshots/` to the output directory and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page, HUD and overlays
- `game/src/scene.js` — the procedural harbor painting and difference anchors
- `game/src/levels.js` — palettes and the three levels
- `game/src/main.js` — state, input, scoring, rendering
- `game/src/sound.js` — synthesized sound effects
- `main.ts` — dossier hand-in program; `vendor/makefun-game.ts` is the kit copy
- `tools/shots.mjs` — headless-Chrome playtest and screenshot driver

MIT licensed.
