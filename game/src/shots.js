// Screenshot staging for the four judged images. Every scene is built out of the real world (blocks
// written straight into the voxel grid, then meshed) and driven through the real game state, so what
// the camera sees is what the game renders. Each scene sets window.__shotReady when it is done.
import { AIR, CORAL, LOG, PEARL, SAND, STONE } from './world/blocks.js';
import { createKeeper } from './actors/keeper.js';

const put = (world, x, y, z, id) => {
  if (x < 0 || z < 0 || x >= world.size || z >= world.size || y < 0 || y >= world.height) return;
  world.set(x, y, z, id);
};

const box = (world, x0, y0, z0, x1, y1, z1, id) => {
  for (let y = y0; y <= y1; y += 1) {
    for (let z = z0; z <= z1; z += 1) {
      for (let x = x0; x <= x1; x += 1) put(world, x, y, z, id);
    }
  }
};

/** Point the camera at a world position through the same yaw/pitch the player uses. */
function lookAt(controls, camera, x, y, z) {
  const dx = x - camera.position.x;
  const dy = y - camera.position.y;
  const dz = z - camera.position.z;
  const length = Math.hypot(dx, dy, dz) || 1;
  controls.setLook(Math.atan2(-dx, -dz), Math.asin(dy / length));
}

/** Where a site's pearl sits, nudged toward the island's middle, so shots stay on the lagoon. */
function pocketSpot(site) {
  const centre = 48;
  return {
    x: Math.round(site.x + (centre - site.x) * 0.45),
    z: Math.round(site.z + (centre - site.z) * 0.45),
  };
}

function caption(text) {
  const cap = document.createElement('div');
  cap.id = 'cover-caption';
  cap.style.position = 'fixed';
  cap.style.top = '12px';
  cap.style.left = '12px';
  cap.style.zIndex = '30';
  cap.style.maxWidth = '330px';
  cap.style.padding = '7px 11px';
  cap.style.background = 'rgba(6, 24, 30, 0.78)';
  cap.style.border = '1px solid rgba(160, 232, 220, 0.26)';
  cap.style.borderLeft = '3px solid #ffcf7a';
  cap.style.borderRadius = '4px';
  cap.style.fontFamily = 'ui-monospace, Menlo, monospace';
  cap.style.fontSize = '10px';
  cap.style.letterSpacing = '0.04em';
  cap.style.lineHeight = '1.45';
  cap.style.color = 'rgba(244, 250, 248, 0.92)';
  cap.textContent = text;
  document.body.appendChild(cap);
  return cap;
}

export function stageShot(name, ctx) {
  const { world, game, camera, controls, ui, player, level, hearts, keeper, eels, banner, objective, minimap } = ctx;

  if (name === 'start') {
    stageTitle(ctx);
    return;
  }

  ui.hideOverlay();
  ui.showHud();

  if (name === 'end') {
    stageEnd(ctx);
    window.__shotReady = true;
    return;
  }

  if (name === 'hero') stageHero(ctx);
  else if (name === 'dive') stageDive(ctx);

  game.tide.markDirty();
  game.forceRebuild();
  game.update(0, player, name === 'dive');

  const headWet = game.tide.isHeadWet(camera.position);
  ui.setUnderwater(headWet);
  ui.setTide(game.tide);
  ui.setPearls(game.rules.pearls);
  ui.setScore(game.score, level.id);
  if (name !== 'dive') ui.setBreath(1, false, false);
  if (minimap) minimap.update(world, game.tide, game.sites, player, eels, controls.yaw());
  window.__shotReady = true;
}

/* ------------------------------------------------------------------ cover: Tide 2, the dam */

function stageHero({ world, game, scene, camera, controls, ui, player, level, hearts, keeper, eels, banner, objective, minimap }) {
  const reefSites = game.sites.filter((s) => s.kind === 'reef');
  const site = reefSites[1] ?? game.sites[1];
  const { x: cx, z: cz } = pocketSpot(site);

  // The layout is staged relative to the island's middle so the lighthouse reads behind the dam.
  const centre = 48;
  const dx = cx - centre;
  const dz = cz - centre;
  const len = Math.hypot(dx, dz) || 1;
  const ox = dx / len;
  const oz = dz / len; // unit step from the island out to the pocket

  // Clear the lagoon and lay a flat sand floor.
  box(world, cx - 20, 2, cz - 20, cx + 20, 16, cz + 20, AIR);
  for (let z = cz - 20; z <= cz + 20; z += 1) {
    for (let x = cx - 20; x <= cx + 20; x += 1) {
      put(world, x, 0, z, STONE);
      put(world, x, 1, z, SAND);
    }
  }

  // The curved coral dam: a thick ring with a crenellated crest, three blocks proud of the sea.
  for (let dz2 = -11; dz2 <= 11; dz2 += 1) {
    for (let dx2 = -11; dx2 <= 11; dx2 += 1) {
      const r = Math.hypot(dx2, dz2);
      if (r < 8.3 || r > 9.6) continue;
      const crest = (dx2 + dz2) % 3 === 0 ? 9 : 8;
      for (let y = 2; y <= crest; y += 1) put(world, cx + dx2, y, cz + dz2, CORAL);
    }
  }

  // The dry pocket: warm sand seven blocks under the crest, a tall slate pedestal, a pearl on top.
  for (let dz2 = -8; dz2 <= 8; dz2 += 1) {
    for (let dx2 = -8; dx2 <= 8; dx2 += 1) {
      if (Math.hypot(dx2, dz2) > 8.5) continue;
      put(world, cx + dx2, 2, cz + dz2, SAND);
    }
  }
  for (let y = 3; y <= 7; y += 1) put(world, cx, y, cz, STONE);
  put(world, cx, 8, cz, PEARL);

  // A little camp in the dry pocket: a driftwood post, a slate bench, a coral flower.
  put(world, cx - 5, 3, cz + 2, LOG);
  put(world, cx - 5, 4, cz + 2, LOG);
  put(world, cx - 6, 3, cz + 2, STONE);
  put(world, cx - 6, 3, cz + 3, STONE);
  put(world, cx + 4, 3, cz + 5, CORAL);
  // A climb of log holds hacked into the inside of the dam.
  for (let y = 3; y <= 8; y += 1) put(world, cx - 7, y, cz + 3, LOG);

  // Old Marrow's lighthouse on the bank behind the dam: slate tower, lit lamp and windows.
  const lx = Math.round(cx - ox * 15 + oz * 16);
  const lz = Math.round(cz - oz * 15 - ox * 16);
  box(world, lx - 2, 2, lz - 2, lx + 2, 4, lz + 2, STONE);
  box(world, lx - 1, 5, lz - 1, lx + 1, 12, lz + 1, STONE);
  box(world, lx - 2, 13, lz - 2, lx + 2, 13, lz + 2, STONE);
  box(world, lx, 14, lz, lx, 14, lz, PEARL);
  box(world, lx - 1, 15, lz - 1, lx + 1, 15, lz + 1, STONE);
  put(world, lx - 2, 10, lz, PEARL);
  put(world, lx + 2, 10, lz, PEARL);
  put(world, lx, 10, lz - 2, PEARL);
  const marrow = createKeeper(scene, { x: lx + 0.5, y: 16, z: lz + 0.5 });
  marrow.group.scale.setScalar(2.4);
  if (keeper.group) keeper.group.visible = false;

  // The sea outside is already high; the pocket stays dry because the dam is sealed.
  game.tide.stage(7, 18);
  game.tide.markDirty();
  game.forceRebuild();

  // Score as if a long Tide 2 run had just held the dam: 950 s + 3 pearls + 48 coral + 18 dry blocks.
  game.score.tick(950);
  for (let i = 0; i < 3; i += 1) game.rules.collectPearl();
  game.score.addCoral(48);
  game.score.addDam(18, level.id);
  game.tide.stage(7, 18);
  game.tide.markDirty();
  game.forceRebuild();
  hearts.damage(1);

  // The player stands in the pocket; the camera sits out over the sea looking back across the dam.
  player.x = cx + 0.5;
  player.y = 4;
  player.z = cz + 0.5;
  camera.position.set(cx + ox * 26, 23, cz + oz * 26);
  lookAt(controls, camera, cx + 0.5, 3.6, cz + 0.5);

  // One Brine Eel riding the surface between the camera and the dam.
  if (eels.eels[0]) {
    const eel = eels.eels[0];
    eel.center = { x: cx + ox * 12 - oz * 13, z: cz + oz * 12 + ox * 13 };
    eel.radius = 2.6;
    eel.angle = Math.atan2(oz, -ox);
    eel.y = 5.4;
    eels.update(0.02, true, player, world, game.tide, hearts, () => {});
  }

  game.forceRebuild();
  if (minimap) minimap.update(world, game.tide, game.sites, player, eels, controls.yaw());
  if (objective) objective.set(level.intro, level.goal, 1, 2);

  banner.showPersistent('DAM HOLDING · 18 DRY BLOCKS');
  const bannerNode = document.getElementById('banner');
  if (bannerNode) bannerNode.style.top = '66%';
  keeper.speakPersistent('seaClose');

  const brand = document.getElementById('brand');
  if (brand) brand.style.display = 'none';
  caption(
    'TIDEFALL — the sea rises every 40 s. Everything you build in water becomes unbreakable coral: '
    + 'build a dam, not a tower.',
  );
}

/* ---------------------------------------------------------------- title: the poster card */

function stageTitle({ world, camera, controls, scene, game }) {
  // A thin coral spire in the lagoon for Marrow to stand on, right beside the wordmark.
  const sx = 53;
  const sz = 82;
  for (let y = 0; y <= 8; y += 1) put(world, sx, y, sz, CORAL);
  put(world, sx, 3, sz + 1, CORAL);
  put(world, sx + 1, 5, sz, CORAL);

  const marrow = createKeeper(scene, { x: sx + 0.5, y: 9, z: sz + 0.5 });
  marrow.group.scale.setScalar(1.6);
  game.forceRebuild();

  camera.position.set(48, 8.4, 90);
  lookAt(controls, camera, 50, 10.4, 49);
  window.__shotReady = true;
}

/* ------------------------------------------------------------- dive: Tide 3, the bell tower */

function stageDive({ world, game, scene, camera, controls, ui, player, level, hearts, eels, banner }) {
  const site = game.sites.find((s) => s.kind === 'grotto') ?? game.sites[0];
  const bx = site.x;
  const bz = site.z;

  // Clear a drowned square of seabed around the ruin.
  box(world, bx - 12, 2, bz - 12, bx + 12, 16, bz + 12, AIR);
  for (let z = bz - 12; z <= bz + 12; z += 1) {
    for (let x = bx - 12; x <= bx + 12; x += 1) put(world, x, 1, z, STONE);
  }

  // The sunken bell tower: a wide plinth, a tall back wall, two low piers, a cap and a coral crown.
  box(world, bx - 3, 1, bz - 3, bx + 3, 2, bz + 3, STONE);
  box(world, bx - 2, 3, bz - 2, bx + 2, 11, bz - 2, STONE);
  box(world, bx - 2, 3, bz - 2, bx - 2, 9, bz + 1, STONE);
  box(world, bx + 2, 3, bz - 2, bx + 2, 9, bz + 1, STONE);
  box(world, bx - 3, 12, bz - 3, bx + 3, 12, bz + 1, STONE);
  box(world, bx - 2, 13, bz - 2, bx + 2, 13, bz + 1, CORAL);
  // The bell hangs in the arch under a driftwood beam; the pearl sits in its mouth.
  put(world, bx, 11, bz - 1, LOG);
  box(world, bx - 1, 9, bz - 1, bx + 1, 10, bz - 1, STONE);
  box(world, bx - 1, 8, bz - 1, bx + 1, 8, bz - 1, LOG);
  for (let dz2 = -1; dz2 <= 1; dz2 += 1) {
    for (let dx2 = -1; dx2 <= 1; dx2 += 1) put(world, bx + dx2, 2, bz + dz2, SAND);
  }
  put(world, bx, 3, bz - 1, STONE);
  put(world, bx, 4, bz - 1, PEARL);
  put(world, bx - 1, 3, bz, STONE);
  put(world, bx + 1, 3, bz + 1, CORAL);
  put(world, bx + 1, 2, bz + 2, STONE);
  put(world, bx - 2, 2, bz + 1, STONE);

  game.tide.stage(11, 16);
  game.tide.markDirty();
  game.forceRebuild();

  // Five pearls already up; the sixth waits on the shelf.
  for (let i = 0; i < 5; i += 1) game.rules.collectPearl();
  game.score.tick(690);
  game.score.addCoral(22);
  game.tide.stage(11, 16);
  game.tide.markDirty();
  game.forceRebuild();

  player.x = bx - 1.2;
  player.y = 4.2;
  player.z = bz + 3.2;

  // A close eel, lit eyes first.
  if (eels.eels[0]) {
    const eel = eels.eels[0];
    eel.center = { x: bx + 1, z: bz + 6 };
    eel.radius = 1.3;
    eel.angle = 2.2;
    eel.y = 5.8;
    eels.update(0.02, true, player, world, game.tide, hearts, () => {});
  }

  // A touch more moonlight so the ruin reads through the murk.
  if (scene.hemi) scene.hemi.intensity = 2.1;
  if (scene.sun) scene.sun.intensity *= 1.4;

  camera.position.set(bx - 3, 6.4, bz + 11);
  lookAt(controls, camera, bx, 5.4, bz - 1);

  banner.showPersistent('PEARL 5 / 6');
  const bannerNode = document.getElementById('banner');
  if (bannerNode) bannerNode.style.top = '72%';
  ui.setBreath(0.45, true, false);
  ui.setTide(game.tide);
  ui.setPearls(game.rules.pearls);
  ui.setScore(game.score, level.id);
}

/* ------------------------------------------------------------- end: the lose screen, flooded */

function stageEnd({ world, game, camera, controls, ui, player, level, hearts, banner, objective, minimap, keeper }) {
  let top = 0;
  for (let z = 0; z < world.size; z += 1) {
    for (let x = 0; x < world.size; x += 1) {
      for (let y = world.height - 1; y > top; y -= 1) {
        if (world.get(x, y, z) !== AIR) { top = Math.max(top, y); break; }
      }
    }
  }

  game.score.tick(170);
  for (let i = 0; i < 4; i += 1) game.rules.collectPearl();
  game.score.addCoral(24);
  game.score.addDam(12, level.id);
  game.tide.stage(top - 1, 24);

  camera.position.set(48, 44, 112);
  lookAt(controls, camera, 48, 6, 47);

  if (objective) objective.hide();
  if (minimap) minimap.hide();
  if (keeper) keeper.hide();
  if (banner) banner.hide?.();
  ui.showResult({
    won: false,
    score: game.score.total,
    best: game.score.total,
    fresh: true,
    seconds: game.score.seconds,
    pearls: game.rules.pearls,
    pearlPoints: game.score.pearlPoints,
    coral: game.score.coral,
    damPoints: game.score.damPoints,
    damBlocks: game.score.damBlocks,
    tide: level.id,
    tideName: level.name,
    tideCount: 3,
  });
}
