[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sugeng-22/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sugeng-22/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Emberfall Lab — Physics Sandbox

Emberfall Lab is a falling-sand physics sandbox that runs entirely in the
browser from static files — no build step, no network, just open
`game/index.html` and start pouring lava on things.

A 232 × 140 cellular world simulates ten interacting materials, and a small
rigid-body engine runs alongside it: wooden crates and stone balls fall,
stack, float, burn and get blown across the map by explosions.

## Materials and how they interact

- **Sand** — piles, slides, and sinks through water and oil.
- **Water** — flows and spreads, douses fire into steam, and turns lava
  into stone with a hiss of steam.
- **Oil** — floats on water and catches fire fast.
- **Wood** — builds walls, houses and towers; burns slowly once lit.
- **Stone** — the indestructible building block (almost — see Acid).
- **Fire** — flickers upward, spreads to fuel, and dies into smoke.
- **Gunpowder** — pours like sand, but lighting it detonates the pile.
- **Lava** — creeps downhill, melts ice, ignites wood and oil, and boils
  water on contact.
- **Ice** — floats in slabs and melts back to water near heat.
- **Acid** — a green liquid that eats through stone, sand and wood.
- **Smoke & Steam** — gases that rise, drift, and (for steam) condense
  back into water.

## Tools

- **Brush** with an adjustable size paints the selected material.
- **Eraser** rubs the world away.
- **Box / Ball** drop rigid bodies: crates stack, float in water and burn;
  stone balls are heavy, sink, and roll.
- **Bomb** sets off an explosion that clears terrain, ignites fuel and
  throws bodies across the screen.

## Demo scenes

Four one-click scenes show the sandbox alive in seconds:

- **Volcano** — a lava spring in the crater, a lake with ice floes, and a
  gunpowder shed built unwisely close to the lava flow.
- **Aquarium** — a glass tank where a sand stream sinks through water,
  oil drifts on the surface, and a lava vent boils in the corner.
- **Tower Fall** — a nine-storey wood-and-stone tower with powder barrels
  at its base, a crate pyramid, and balls balanced on top.
- **Fireworks** — automatic sky bursts over launch pads, plus a powder
  tower with a fuse trail waiting for a spark.

## Controls

- Mouse: paint / use the selected tool (strokes are gap-free).
- Keys **1–9, 0**: pick a material. **[** and **]**: brush size.
- **Space**: pause. **C**: clear.
- Optional generated sound effects (WebAudio, no audio files) on the
  Sound toggle: explosion thumps, firework pops, UI clicks.

## Layout of the source

- `game/index.html` — page, toolbar and stage.
- `game/src/materials.js` — material ids and the property table.
- `game/src/world.js` — the cell grid, emitters, explosions, firework bursts.
- `game/src/simulation.js` — the cellular rules and material reactions.
- `game/src/bodies.js` — the rigid-body engine (crates and balls).
- `game/src/render.js` — canvas renderer with per-cell colour variation.
- `game/src/scenes.js` — the four demo scenes.
- `game/src/input.js` — pointer and keyboard input.
- `game/src/sound.js` — synthesised sound effects.
- `game/src/main.js` — wiring, toolbar and the main loop.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored
  `buildDossier` from `vendor/makefun-game.ts`.
- `serve.ts` — a tiny local static server (`node serve.ts`, then open
  http://localhost:8080).

MIT licensed — see `LICENSE`.
