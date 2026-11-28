// Boot and the one loop. Builds the island from its seed, wires the renderer, controls, game and
// HUD together, and drives fixed-size frames: read input, move the body, break or place the block
// under the crosshair, climb the tide, paint. The title card stays up (and the island keeps
// breathing behind it) until the player clicks in.

import { WORLD } from './config.js';
import { createGame } from './game.js';
import { createPlayer, updatePlayer } from './player/physics.js';
import { createControls } from './player/controls.js';
import { createScene } from './render/scene.js';
import { createBlockAtlas } from './render/textures.js';
import { createUI } from './ui.js';
import { generateIsland } from './world/terrain.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261128;

const canvas = document.getElementById('game');
const { world, spawn } = generateIsland(seed, WORLD.size, WORLD.height, WORLD.seaLevel);
const { renderer, scene, camera, water, sky } = createScene(canvas, WORLD.size);
const atlas = createBlockAtlas();
const player = createPlayer(spawn);

let playing = false;
let lastTime = performance.now();

const controls = createControls(canvas, camera, {
  onLockChange(locked) {
    playing = locked;
    if (locked) ui.hideOverlay();
    else ui.showPause();
  },
});

const ui = createUI(atlas, () => controls.lock());
const game = createGame({ world, spawn, scene, camera, atlas });

document.getElementById('overlay').addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  if (!controls.isLocked()) controls.lock();
});

// A handle for the console and screenshot staging; the game plays without it.
window.__tidefall = { world, player, camera, scene, game, controls, ui, spawn };

ui.showTitle();
ui.setHotbar(game.inventory, game.selected);
ui.setTide(game.seaLevel);
camera.position.set(player.x, player.y + player.eye, player.z);
controls.setLook(Math.PI, -0.16);
sky.position.copy(camera.position);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const action = controls.take();

  if (playing) {
    game.selectSlot(action.slotPick);
    game.cycleSlot(action.slotStep);
    updatePlayer(world, player, dt, action.move, action.jump);
    camera.position.set(player.x, player.y + player.eye, player.z);
    game.update(dt, player);
    if (action.breaks > 0) game.breakBlock();
    if (action.places > 0) game.placeBlock(player);
  } else {
    // The sea keeps moving behind the title card, so the island never looks frozen.
    water.material.uniforms.uTime.value += dt * 0.6;
  }

  sky.position.copy(camera.position);
  const underwater = camera.position.y < game.seaLevel;
  ui.setUnderwater(underwater);
  ui.setHotbar(game.inventory, game.selected);
  ui.setTide(game.seaLevel);
  ui.toast(game.takeMessage());

  renderer.render(scene, camera);
}

requestAnimationFrame(frame);
