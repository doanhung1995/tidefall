// Screenshot staging: a `?shot=` query puts the camera and the sea exactly where a still needs them,
// using the real world and the real materials. Nothing here runs during play. Each scene runs the real
// game code forward deterministically and sets window.__shotReady so the capture tool can wait on it.

import { CORAL, PEARL, AIR } from './world/blocks.js';

const SAND = 1;
const STONE = 4;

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

  if (name === 'play') {
    game.tide.stage(5, 6);
    camera.position.set(reef.x + 9, 7.6, reef.z + 11);
    lookAt(controls, camera, reef.x + 2, 4.6, reef.z - 1);
  } else if (name === 'build') {
    const cx = reef.x;
    const cz = reef.z;
    game.tide.stage(4, 8);
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      for (let z = cz + 1; z <= cz + 3; z += 1) world.set(x, 5, z, STONE);
    }
    world.set(cx, 5, cz + 2, SAND);
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      for (let y = 2; y <= 6; y += 1) world.set(x, y, cz, CORAL);
    }
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      for (let z = cz - 3; z <= cz - 1; z += 1) world.set(x, 1, z, SAND);
    }
    world.set(cx, 6, cz + 2, PEARL);
    game.tide.markDirty();
    game.forceRebuild();
    camera.position.set(cx, 8.0, cz + 9.0);
    lookAt(controls, camera, cx, 3.0, cz - 2);
  } else if (name === 'end') {
    game.tide.stage(14, 20);
    game.score.tick(240);
    game.score.addCoral(12);
    for (let i = 0; i < 6; i += 1) game.rules.collectPearl();
    ui.showResult({
      won: true,
      score: game.score.total,
      best: Math.max(game.score.total, 0),
      fresh: true,
      seconds: game.score.seconds,
      pearls: game.rules.pearls,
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