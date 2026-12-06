# space-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/swift-finch-51-3820/space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/swift-finch-51-3820/space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Driftward** — a space exploration game for the browser. You fly the survey ship *Meridian Lark* through the Veiled Expanse, a seeded star chart of twenty worlds, under a charter: survey all **5 ★ Prime Worlds** before the Veil closes on star-day 60. Flight is Newtonian — thrust, drift, retro-brake — and every burn costs **FUEL**, while every world pulls with real gravity you can slingshot off or crash into. A **scan pulse (E)** spends fuel to name the `?` blips; settling into a world's dashed **orbit ring** and surveying **(F)** banks DATA, costs 2 star-days, and changes the next move: ice giants refill your tanks, ember worlds pay rich data but scorch the hull, echo relics sing out the position of a hidden Prime World, and derelict wrecks carry upgrades (a wider scanner, thriftier sails, a plated hull). Clicking any world lays a course whose line prices the trip in fuel before you burn. The ship's log on the right records everything found. Run out of hull, days, or drift and the Lark is lost.

## The screenshots

1. **In flight** — thrust lit, a scan pulse rolling out, a course laid to the Prime World Nymora with its price in fuel on the nav card; two Prime Worlds already gold-ringed on the chart.
2. **A survey comes home** — an ice giant charted, tanks siphoned full, the banner and the log agreeing; a derelict and the Shatterbelt in reach.
3. **How to fly the Lark** — the in-game teaching screen: charter, gravity, scanning, surveying, and how the Lark is lost.
4. **The expanse is charted** — the victory card: 5/5 Prime Worlds, 14 discoveries, 486 data brought home with 13 star-days to spare.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

The game is plain static files under `game/` — no build step, no network. Opening `game/index.html` directly in a desktop browser works too. A different expanse is one query away: `?seed=12` charts a new one.

## Controls

- **W / ↑** — thrust · **A D / ← →** — turn · **S / ↓** — retro-brake
- **E** — scan pulse (3 fuel) · **F** — survey from orbit (2 star-days)
- **Mouse** — click a world to lay a course (the card prices the trip)
- **H** — how to fly · **P** — pause · **Enter** — launch / fly a new expanse

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run twice, the output is byte-identical. Screenshots are deterministic scenes of the game itself, staged by `game/src/shots.js` from the queries listed in `shots.json` (`?shot=play|discovery|howto|end`, with `&seed=`).

## Layout

- `game/index.html` — the page, the panel markup and its styles
- `game/src/config.js` — tuning: ship, economy, physics, chart size
- `game/src/random.js` — the seeded random stream and the name forge
- `game/src/world.js` — the expanse: world kinds, generation, survey yields
- `game/src/render.js` — all canvas drawing: chart, ship, screens, minimap
- `game/src/panel.js` — the DOM panel: gauges, nav card, ship's log
- `game/src/input.js` — keyboard and mouse
- `game/src/main.js` — boot, flight physics, scan/survey rules, win and lose
- `game/src/shots.js` — the deterministic screenshot scenes

Licensed under the MIT License (see `LICENSE`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
