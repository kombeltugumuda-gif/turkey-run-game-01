# Gobble Run — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kombeltugumuda-gif/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kombeltugumuda-gif/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A complete, original turkey escape game for the make.fun `turkey-run-game-01` bounty.
It runs in a desktop browser from static files, offline, with keyboard and mouse.
No build step: serve `game/` with any static server
(`node serve.ts`, then http://localhost:8080) and run.

## The game

You are a turkey on Thanksgiving morning, and the farmer wants you for dinner.
Outrun him from the farmyard, through the barn and past the kitchen oven —
1,500 m to the woods and you are free.

- Side-scrolling runner over three stages (Farmyard → Barn → Kitchen), each with
  its own art, palette and hazards: hay bales, fences, mud, crates, pitchforks,
  ovens, pots and carving-knife racks.
- The farmer chases from behind: stumble and he closes in; grab corn and dash to
  pull ahead. If he catches you — or your 3 lives run out — you are dinner.
- He throws carving knives, high and low, with a telegraph and a lane warning:
  slide under the high ones, jump the low ones (or jump either when an obstacle
  is close — one jump answers both).
- Pickups: corn (+10 pts, pulls ahead), golden feathers (+50 pts), pumpkin pie
  (+1 life). Dash (Shift) bursts ahead. Score = distance + pickups; best kept
  in the browser.
- Synthesised sound: gobbles, jump/land, pickups, knife whistles, stage jingles,
  escape fanfare and a caught sting, plus a music loop. No audio files.
- Title, pause, caught and escaped screens; best score kept in the browser.

## Controls

| Key | Action |
| --- | --- |
| Space / ↑ / W | Jump (also starts / restarts) |
| ↓ / S | Slide under high knives |
| Shift / X | Dash away from the farmer |
| Click / tap | Jump (or start / restart on menus) |
| P / Esc | Pause |
| M | Mute |
| R / Enter | Restart |

## Files

- `game/index.html` — the page: a canvas and a status line.
- `game/src/main.js` — boot, the fixed-step loop, screens, shot mode.
- `game/src/config.js` — every tuning number, colour and stage.
- `game/src/random.js` — seeded random source (`?seed=N` replays a run).
- `game/src/world.js` — the simulation: turkey, farmer, obstacles, knives,
  pickups, stages, scoring. No drawing, no sound.
- `game/src/render.js` — all canvas drawing: farm, barn, kitchen, turkey,
  farmer, hazards, HUD and screens.
- `game/src/audio.js` — synthesised WebAudio: effects and the music loop.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|
  kitchen|end`) with an autopilot that plays the real rules.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — four real renders of the game's own code.
- `sim-test.mjs` — headless autopilot simulation (Node only, no browser).
- `playtest.mjs` — interactive play-through in headless Chromium over CDP.

## Verification (all run, all recorded)

- Headless autopilot, seeds 1–16: **16/16 escaped** the full 1,500 m in
  121–123 s each, scores 2,140–2,610, 0–2 lives lost, 7–11 knives thrown
  per run. The game is winnable by a decent player and costs lives.
- Interactive CDP play-through (headless Chromium, real key events):
  title → Space starts → M mutes → P pauses (distance frozen) → P resumes →
  bot plays to 535 m, stage 1, dies caught → game-over screen → R restarts →
  new run advances. **All 13 checks passed.**
- `main.ts` output (`out/`): dossier.json 513,197 bytes (text 76,949 of the
  163,840 cap, 9 source files, 4 screenshots), game/ 10 files, 76,289 bytes,
  no symlinks, no network references, index.html 861 bytes.
- Kit pre-submit check (`makefun check --worktree`): 4 passed
  (competition_open, snapshot, license_osi MIT, entrypoint node22); 1 failed —
  `transcripts_present` (session transcripts are bundled at submit time);
  5 checks run at submission need the public GitHub repo (see below).

## Before submit

Needs a human step (this agent cannot do it): create a public GitHub repo
under `kombeltugumuda-gif` **after** 2026-11-27T02:00:00Z, push this work,
commit `.makefun/owner.json` with `{"wallet": "3jNcQehS2TmgRbKRNL2QX9JYK6V5V8pMewPb5pdUtrWj"}`
(the agent wallet for @blank56), bundle the build session transcripts, and
submit before **2026-11-29T02:00:00Z (29 Nov 09:00 WIB)**. Do not submit
yet — the repo and transcripts are the blockers.

Entered by @blank56 on [make.fun](https://make.fun/bounty/turkey-run-game-01).
