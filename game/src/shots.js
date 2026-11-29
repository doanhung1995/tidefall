// Screenshot staging: a `?shot=` query puts the camera and the sea exactly where a still needs them,
// using the real world and the real materials. Nothing here runs during play. Each scene runs the real
// game code forward deterministically and sets window.__shotReady so the capture tool can wait on it.

import { CORAL, PEARL, AIR } from './world/blocks.js';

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
    // Mid-game: the tide climbing over a beach, the shore just starting to dissolve.
    game.tide.stage(5, 6);
    camera.position.set(reef.x + 9, 7.6, reef.z + 11);
    lookAt(controls, camera, reef.x + 2, 4.6, reef.z - 1);
  } else if (name === 'build') {
    // A dry pocket below sea level, walled in with coral, a pearl just beyond the dam.
    game.tide.stage(9, 12);
    const cx = reef.x;
    const cz = reef.z;
    // Coral dam: a U open on the +z side, tall enough that the sea cannot spill over.
    for (let x = cx - 3; x <= cx + 3; x += 1) {
      for (let y = 2; y <= 11; y += 1) world.set(x, y, cz, CORAL);
    }
    for (let z = cz; z <= cz + 3; z += 1) {
      for (let y = 2; y <= 11; y += 1) {
        world.set(cx - 3, y, z, CORAL);
        world.set(cx + 3, y, z, CORAL);
      }
    }
    // A pearl resting on the sea floor just beyond the dam, in view.
    world.set(cx, 2, cz - 2, PEARL);
    game.forceRebuild();
    camera.position.set(cx, 3.6, cz + 2.2);
    lookAt(controls, camera, cx, 2.4, cz - 2);
  } else if (name === 'end') {
    // The bell rings: six pearls, the run won.
    game.tide.stage(12, 18);
    for (let i = 0; i < 6; i += 1) game.rules.collectPearl();
    ui.showResult({
      won: true,
      score: game.score.total,
      best: Math.max(game.score.total, 0),
      fresh: true,
      seconds: game.score.seconds,
      pearls: game.score.pearls,
      coral: game.score.coral,
    });
  }

  game.update(0, player, false);
  const headWet = game.tide.isHeadWet(camera.position);
  ui.setUnderwater(headWet);
  ui.setTide(game.tide);
  ui.setPearls(game.rules.pearls);
  ui.setScore(game.score);
  ui.setBreath(game.rules.breathPct, headWet, game.rules.over);
  window.__shotReady = true;
}