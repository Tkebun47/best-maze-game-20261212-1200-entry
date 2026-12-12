# LENTERA LABIRIN 🏮

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Tkebun47/best-maze-game-20261212-1200-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Tkebun47/best-maze-game-20261212-1200-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A lantern-lit bamboo maze at night. You are the little hooded keeper of the garden lantern: gather **3 light runes** to unseal the golden **GERBANG FAJAR** (Dawn Gate), dodge the blue guardian wisps that sigh you back to your last rune, and escape before sunrise — across three ever-bigger procedural gardens (Kebun, Rumpun, Gerbang Fajar).

Your lantern light reveals the maze as you walk: explored paths stay dimly lit on the main screen, and the **minimap fills in tile by tile**. Every run is **timed and step-counted**, ending in a star-rated dawn result.

## How to play

| Control | Action |
|---|---|
| **WASD / Arrow keys** | Walk (smooth, not tile-hopping) |
| **Shift** | Sprint (drains stamina) |
| **Space / Right-click** | Lantern compass — a golden needle points to the gate for 3s (5s cooldown) |
| **Left-click** | Drop a golden marker pin |
| **P / Esc** | Pause |
| **R** | Restart level |
| **M** | Mute |

- 💎 Light runes float and glow teal — collect all 3 to open the gate. Each rune is also your respawn point.
- 👻 Blue wisps patrol the bamboo and chase when you stray close. A touch costs +5 seconds, never game over.
- 🌅 Clear all 3 levels for your total time, total steps, and 1–3 stars. Play again on a fresh seed.

## Tech

Plain static files under `game/` — no build step, no network requests, no libraries. Canvas 2D rendering with procedural bamboo/floor textures, fireflies and falling leaves; all sound (footsteps, rune chimes, wisp sighs, gate chord, crickets) is synthesized with WebAudio. Mazes are seeded procedural (recursive backtracker + loops), so `?seed=N` reproduces a run and `?shot=cover|rune|deep|result` stages the screenshots in `screenshots/`.

Run locally: `node serve.ts` then open http://localhost:8080

Source layout (`game/src/`): `config` constants · `random` seeded PRNG · `maze` generation + BFS · `player` movement/stamina/exploration · `wisps` patrol AI · `render` night-garden drawing · `hud` HUD/minimap/screens · `input` keyboard+mouse · `audio` procedural WebAudio · `shots` screenshot staging · `main` game loop.

<sub>Entered on [make.fun](https://make.fun/?ref=85mwn9zn&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
