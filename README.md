# Spiral Reach Survey — a space exploration game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/NoobCoderBigRoc/makefun-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/NoobCoderBigRoc/makefun-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game for the make.fun best-space-exploration-game bounty — entered in [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) on make.fun.

Pilot a lone survey ship along a golden spiral nebula arm and chart all
six survey sites before your fuel runs dry: the ice mines of Frostveil, the
living world Verdance, magma Emberfall beside a pulsing solar-flare zone, a
derelict station hidden in an asteroid belt, the ringed Halcyon Giant, and
the Spiral Beacon at the arm's far end. Every site must be scanned the slow
way — drift into its ring, kill your speed, hold position — and every
discovery lands in the ship's log with the data and ore it paid out.

Fuel is the route-planning game: thrust burns it, distance is expensive,
and Aurora Station at the start will refuel you exactly once. Asteroids
only bite on a fast impact, so a careful pilot can thread the belt slowly;
the flare zone burns anyone caught inside when it fires, and its countdown
is always on the HUD.

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
the printed address). No network, no build step, no dependencies.

- **Thrust** — WASD or arrow keys (the ship drifts with real inertia)
- **Brake + scan** — hold Space (brake anywhere; scan inside a site's ring)
- **Pause** — P · **Restart** — R · **Mute** — M · **Launch** — Enter or click
- Leave the title screen idle and attract mode flies the route by itself.

The HUD shows FUEL, HULL, DATA, ORE, SITES charted and the mission clock,
with the discovery log recording every find at bottom-right. A 3-2-1
countdown starts each run; scanning all six sites ends it with a full
survey report, and running the hull or the tank dry ends it the other way.

## Layout

- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library
- `game/src/config.js` — all tuning: ship handling, fuel economy, flare cycle
- `game/src/starmap.js` — the seeded sector: spiral arm, six sites, belt, station
- `game/src/ship.js` — ship state, damage and loss conditions
- `game/src/physics.js` — inertia, braking, collisions, flare exposure
- `game/src/scan.js` — scanning, docking/refuel and the discovery log
- `game/src/render.js` — world drawing: nebula, planets, ship, particles
- `game/src/hud.js` — resource bar, log panel, title/pause/end screens
- `game/src/audio.js` — WebAudio-synthesized engine and effects, no files
- `game/src/input.js` — keyboard and mouse
- `game/src/main.js` — the game loop and state machine
- `game/src/shots.js` — deterministic `?shot=` scenes for the screenshots

## License

MIT — see `LICENSE`.
