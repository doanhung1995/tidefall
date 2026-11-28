// Screenshot staging, the way the kit's starter does it: a `?shot=` query puts the camera and the
// sea exactly where a still needs them, using the real world and the real materials. Nothing here
// runs during play.

import { CORAL } from './world/blocks.js';

function lookAt(controls, camera, x, y, z) {
  const dx = x - camera.position.x;
  const dy = y - camera.position.y;
  const dz = z - camera.position.z;
  const length = Math.hypot(dx, dy, dz) || 1;
  controls.setLook(Math.atan2(-dx, -dz), Math.asin(dy / length));
}

export function stageShot(name, { world, game, camera, controls, ui, player }) {
  if (!name || name === 'start') {
    window.__shotReady = true;
    return;
  }

  ui.hideOverlay();
  ui.showHud();

  const reef = game.sites.find((site) => site.kind === 'reef') ?? game.sites[1];
  const grotto = game.sites.find((site) => site.kind === 'grotto') ?? game.sites[0];

  if (name === 'play') {
    // A coral dam built up over a reef rim, with the sea just under its top.
    game.tide.stage(5, 7);
    for (let dy = 1; dy <= 3; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        world.set(reef.x + dx, 2 + dy, reef.z - 2, CORAL);
      }
    }
    for (let dy = 0; dy <= 1; dy += 1) {
      world.set(reef.x + 2, 2 + dy, reef.z, CORAL);
    }
    game.forceRebuild();
    camera.position.set(reef.x + 7.2, 6.4, reef.z + 8.4);
    lookAt(controls, camera, reef.x, 3.2, reef.z);
  } else if (name === 'end') {
    // Inside a flooded grotto, eye to eye with a pearl.
    game.tide.stage(10, 14);
    camera.position.set(grotto.x + 1.6, 2.5, grotto.z + 1.6);
    lookAt(controls, camera, grotto.x + 0.5, 1.45, grotto.z + 0.5);
  }

  game.update(0, player, false);
  const headWet = game.tide.isHeadWet(camera.position);
  ui.setUnderwater(headWet);
  ui.setTide(game.tide);
  ui.setPearls(game.rules.pearls);
  ui.setScore(game.score);
  ui.setBreath(game.rules.breathPct, headWet, false);
  window.__shotReady = true;
}
