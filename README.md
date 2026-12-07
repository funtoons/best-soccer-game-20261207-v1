# Riverside Cup — 5-a-side soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/funtoons/best-soccer-game-20261207-v1/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/funtoons/best-soccer-game-20261207-v1/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game that runs in a desktop browser from static
files — no network requests, no build step. Ember Foxes vs Harbour Herons at
Riverside Park: two halves on a real clock, passing, pressing, hold-to-charge
shooting, stamina that shapes every sprint, throw-ins, corners, goal kicks,
goalkeepers who dive, and a crowd that erupts when the ball crosses the line.

## Play

Open `game/index.html` from any static server (or run `node serve.ts` and open
http://localhost:8080).

- **WASD / arrows** — move (you control the ringed player; control switches
  automatically to the teammate nearest the ball)
- **SHIFT** — sprint (drains stamina; a gassed player runs slower)
- **SPACE** — pass to the best teammate in your direction
- **Hold K, release** — charge and shoot; aim with ↑ / ↓ while charging
- **Click the pitch** — shoot toward the mouse
- **L** — tackle lunge · **Q** — switch player · **P** — pause · **M** — mute

Pick a difficulty (Amateur / Pro / Legend) and a match length (2 / 3 / 5 min)
on the title screen. The title screen runs a live AI-vs-AI attract match
behind the menu. Pause shows the formation board and live match stats;
full-time shows the full match report.

## How it is built

Plain ES modules + canvas 2D, split one job per file under `game/src/`:

- `config` / `util` / `rng` — tuning, math, seeded randomness
- `input` / `audio` — keyboard+mouse, synthesised WebAudio sounds
- `pitch` / `ball` / `player` / `teams` — the world and its actors
- `ai` / `goalkeeper` — positioning, pressing, attacking, diving saves
- `passing` / `shooting` / `tackling` — the three verbs of the game
- `match` / `rules` / `stats` / `commentary` — clock, restarts, numbers, voice
- `crowd` / `particles` — the stands, the goal wave, confetti
- `render-*` — pitch, players, ball, crowd, HUD, menus
- `shots` — deterministic screenshot scenes (`?shot=cover|goal|tactics|end`)
- `game` / `main` — orchestrator and bootstrap

Screenshots in `screenshots/` are real renders of the game's own code,
taken headless from `?shot=` scenes. `main.ts` hands the entry in with the
kit's `vendor/makefun-game.ts` dossier builder.

## License

MIT — see [LICENSE](LICENSE).
