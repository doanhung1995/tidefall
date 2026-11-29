# TIDEFALL

TIDEFALL is a first-person voxel sandbox: a small island of grass and sand
sits in a climbing sea that rises block by block, dissolving the sand it
touches and turning anything built in the water to coral. Dive for six pearls,
or wall the sea out of a pocket and stand in it dry.

- `game/`: the game as static files, `index.html` and its ES modules, no
  library and no network request. `?shot=start|play|build|end&seed=N` stages a
  screenshot scene and sets `window.__shotReady`.
- `screenshots/`: four JPEG screenshots of the game; the first by name is the
  cover (`1-title.jpg`, `2-tide.jpg`, `3-coral-dam.jpg`, `4-end.jpg`).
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
