[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/jefriidan15/best-physics-sandbox-game-20261129-0300-westi/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/jefriidan15/best-physics-sandbox-game-20261129-0300-westi/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Tumbleworks — a physics sandbox game

A gravity yard where you drag planks, beams, balls, wheels, ropes and weights into
the scene, joint them together, then drop weights and swing a wrecking ball and watch
the whole thing collapse, roll, stack and tumble. Three challenge yards (Topple the
Tower, Bridge the Gap, Roll Home) plus a free yard, with a parts budget, stars and a
score — or just build something tall and knock it down.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network requests, no build
step — `game/` is plain static files.

**Controls:** `1–8` pick a tool · click to place, drag to aim a plank or beam ·
drag any part to move it · right-click to erase · `Space` pause · `R` rebuild ·
`N` next yard · `M` mute.

## How it works

- `game/src/physics.js` — an original verlet engine: particles, distance
  constraints (breakable), circle collisions and static segments, fixed timestep.
- `game/src/parts.js` — the buildable pieces: planks, beams, balls, wheels, ropes,
  weights, the wrecking ball and crates.
- `game/src/levels.js` — the four yards and how winning is measured.
- `game/src/render.js` — all drawing, in one place, on plain Canvas 2D.
- `game/src/input.js` / `game/src/audio.js` — mouse + keyboard, and synthesised
  Web Audio effects (no audio files).
- `game/src/shots.js` — the four deterministic screenshot scenes.
- `softcanvas.js` — a tiny software Canvas 2D subset + PNG encoder (Node stdlib
  only), so `main.ts` renders the screenshots headlessly from the game's own code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` to `/output`, renders the four screenshots
deterministically (seeded RNG, fixed timestep — two runs are byte-identical) and
writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
