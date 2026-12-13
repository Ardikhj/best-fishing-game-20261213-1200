# Lantern Shoal

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Ardikhj/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Ardikhj/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A day of fishing on one lake, built for the
[make.fun "best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

Dawn to lantern-light, you cast from three spots — the Reed Shallows, the Old
Pier, and the Lantern Hole where the bottom falls away. Eight invented fish
live at their own depths and hours: Silt Sprats in the warm shallows at noon,
Glasswing Trout only at dawn, the Moonwake Eel and the Gilded Lanternfish in
the deep after dark. Bait, spot, cast distance, and the hour all decide what
comes to look at your hook.

## How to play

- **Aim** with the mouse or ↑ / ↓, **hold** Space or the mouse to charge,
  **release** to cast. Far casts reach deep water.
- **Nibbles are lies.** Strike (Space / click) only when the bobber plunges.
- **Reeling** is a reading game: hold to gain line, ease off when the fish
  gathers itself and surges, or the tension meter reaches the snap line.
- **A / D** changes spot, **1–3** picks bait (Dock Crumb, Glowgrub, Royal
  Moth), **B** opens the tackle shop (rod, reel, silk line, pier lantern),
  **L** opens the collection log, **M** toggles sound.
- Earn the day's coin goal before 22:00. Gear, coins, and the log carry
  over; tomorrow's goal is steeper.

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or `node serve.ts` and open http://localhost:8080 in desktop Chrome.
Every sound is synthesised with WebAudio and every fish is drawn with canvas
paths — there are no image or audio assets.

`node main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`.
