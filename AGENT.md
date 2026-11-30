# TIDEFALL

TIDEFALL is a first-person voxel sandbox played over three tides. A small
island of grass, sand and slate sits in a sea that climbs a block at a time,
dissolving the sand it touches and setting anything built in the water into
unbreakable coral. Each tide is a fresh island with two pearls sunk under the
waterline; raise two and the tide bell pushes the sea back, and the run carries
your hearts, score and pearls to the next tide.

- **Old Marrow** keeps the lighthouse. He calls each tide in, tells you where
  the pearls are, and rings the bell when the sixth one comes up.
- **Brine Eels** patrol the shallows from Tide 2 on. A touch costs a heart and
  shoves you back; solid coral stops them the way it stops the sea.
- **Coral dams** are the other answer: a placed block blooms into coral after
  five seconds, sealed pockets below the waterline stay dry, and a dry pocket
  holds air while you dig the pearls out of the rock.

## What's where

- `game/`: the game as static files, `index.html` and its ES modules, no
  library and no network request. `?shot=hero|start|dive|end&seed=N` stages a
  screenshot scene and sets `window.__shotReady`; `?level=1..3&seed=N` starts a
  run at that tide.
- `screenshots/`: four JPEG screenshots of the game; the first by name is the
  cover (`1-cover.jpg`, `2-title.jpg`, `3-dive.jpg`, `4-end.jpg`).
- `shots.json`: the scene each screenshot was taken from.
- `tools/shoot.ts`: captures the screenshots (Node 22, standard library).
- `main.ts`: hands the entry in (copies `game/` and `screenshots/` to the
  output dir and writes `dossier.json`).
- `serve.ts`: `node serve.ts` serves `game/` on http://localhost:8080.
- `vendor/makefun-game.ts`: make.fun's dossier library; keep it unchanged.
- `LICENSE`: keep unchanged.

## Run it

```
node serve.ts
```

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Check that `out/dossier.json` is written, then run the kit's check.
