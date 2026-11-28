// Boot and the one loop. Builds the island from its seed, wires the renderer, controls, game and
// HUD together, and drives fixed-size frames: read input, swim or walk the body, mine or build the
// block under the crosshair, let the sea and its rules run, then paint. The run starts when the
// player takes the mouse; the sea waits for nobody after that.

import { createAudio } from './audio.js';
import { loadBest, saveBest } from './best.js';
import { WORLD } from './config.js';
import { createGame } from './game.js';
import { createPlayer, updatePlayer } from './player/physics.js';
import { createControls } from './player/controls.js';
import { createScene } from './render/scene.js';
import { createBlockAtlas } from './render/textures.js';
import { createUI } from './ui.js';
import { generateIsland } from './world/terrain.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261128;

const canvas = document.getElementById('game');
const { world, spawn, sites } = generateIsland(seed, WORLD.size, WORLD.height);
const { renderer, scene, camera, water, waterMask, sky, setUnderwater } = createScene(canvas, WORLD.size);
const atlas = createBlockAtlas();
const player = createPlayer(spawn);
const audio = createAudio();

let state = 'title'; // 'title' | 'playing' | 'paused' | 'won' | 'lost'
let lastTime = performance.now();
let shake = 0;
let lastPearls = 0;

const controls = createControls(canvas, camera, {
  onLockChange(locked) {
    if (state === 'won' || state === 'lost') return;
    if (locked) {
      // Coming in from the title, the orbit hands the view back to the body on the beach.
      if (state === 'title') lookAtNearestPearl();
      state = 'playing';
      ui.hideOverlay();
    } else if (state === 'playing') {
      state = 'paused';
      ui.showPause();
    }
  },
});

const ui = createUI(atlas, {
  onStart: () => {
    audio.unlock();
    controls.lock();
  },
  onRestart: () => window.location.reload(),
});
const game = createGame({ world, spawn, sites, scene, camera, water, waterMask, atlas, audio });

document.getElementById('overlay').addEventListener('click', (event) => {
  audio.unlock();
  if (event.target.closest('button')) return;
  if (!controls.isLocked()) controls.lock();
});

// Any key press is also a gesture: it is what lets the sound start.
window.addEventListener('keydown', (event) => {
  audio.unlock();
  if (event.code === 'Escape') {
    // Browsers normally drop the pointer lock on Esc; asking for it makes the pause sure either way.
    if (document.pointerLockElement) document.exitPointerLock();
  } else if (event.code === 'KeyM') {
    ui.toast(audio.toggle() ? 'Sound off' : 'Sound on');
  } else if (event.code === 'KeyR' && (state === 'won' || state === 'lost')) {
    window.location.reload();
  }
});

// A handle for the console and screenshot staging; the game plays without it.
window.__tidefall = { world, player, camera, scene, game, controls, ui, spawn, sites, water, waterMask, audio };

// Face the nearest pearl: the first thing to do on this island is find one.
function lookAtNearestPearl() {
  camera.position.set(player.x, player.y + player.eye, player.z);
  const nearest = sites.reduce((bestSite, site) => {
    const d = Math.hypot(site.x - spawn.x, site.z - spawn.z);
    return d < bestSite.d ? { site, d } : bestSite;
  }, { site: sites[0], d: Infinity }).site;
  const toX = nearest.x + 0.5 - spawn.x;
  const toZ = nearest.z + 0.5 - spawn.z;
  controls.setLook(Math.atan2(-toX, -toZ), -0.3);
}
lookAtNearestPearl();
sky.position.copy(camera.position);

// The title screen's slow orbit: the whole island and the sea it is losing, from out over the water.
const ISLAND = WORLD.size / 2;
let orbitAngle = 0.7;
function orbitTitleCamera(dt) {
  orbitAngle += dt * 0.055;
  const radius = 76;
  camera.position.set(
    ISLAND + Math.cos(orbitAngle) * radius,
    39 + Math.sin(orbitAngle * 0.7) * 7,
    ISLAND + Math.sin(orbitAngle) * radius,
  );
  camera.lookAt(ISLAND, 12, ISLAND);
}
if (state === 'title') {
  orbitTitleCamera(0);
  camera.lookAt(ISLAND, 12, ISLAND);
}

ui.showTitle();
ui.setHotbar(game.inventory, game.selected);
ui.setPearls(0);
ui.setScore(game.score);
ui.setTide(game.tide);
ui.setBreath(1, false, false);

// One zero-length frame so the sea has its surface mask and its height before anything is drawn.
game.update(0, player, false);

// A staged still renders the world from a camera nothing else moves: no orbit, no body, no tide.
const shot = params.get('shot');
if (shot) {
  if (shot !== 'start') state = 'cinema';
  stageShot(shot, { world, game, camera, controls, ui, player });
}

function endRun() {
  state = game.rules.state; // 'won' | 'lost'
  if (document.pointerLockElement) document.exitPointerLock();
  const before = loadBest();
  const best = saveBest(game.score.total);
  const fresh = game.score.total > 0 && game.score.total > before;
  audio.play(state === 'won' ? 'win' : 'drown');
  ui.setBest(best);
  ui.showResult({
    won: state === 'won',
    score: game.score.total,
    best,
    fresh,
    seconds: game.score.seconds,
    pearls: game.score.pearls,
    coral: game.score.coral,
  });
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const action = controls.take();
  let headWet = false;

  if (state === 'playing') {
    game.selectSlot(action.slotPick);
    game.cycleSlot(action.slotStep);
    updatePlayer(world, player, dt, action.move, action.jump, game.tide.isBodyWet(player));
    camera.position.set(player.x, player.y + player.eye, player.z);
    headWet = game.tide.isHeadWet(camera.position);
    game.update(dt, player, headWet);
    if (game.tide.rose) shake = 0.85;
    if (action.breaks > 0) game.breakBlock();
    if (action.places > 0) game.placeBlock(player);
    if (game.rules.over) endRun();
  } else {
    // The sea keeps breathing behind the cards; nobody is swimming, so nothing is spent.
    water.material.uniforms.uTime.value += dt * 0.7;
    if (state === 'title') orbitTitleCamera(dt);
    headWet = game.tide.isHeadWet(camera.position);
    ui.drawLogo(now / 1000);
  }

  // The sea climbing shoves the whole view for a moment, then settles.
  if (shake > 0.001) {
    shake = Math.max(0, shake - dt * 1.7);
    const jolt = shake * 0.24;
    camera.position.x += (Math.random() - 0.5) * jolt;
    camera.position.y += (Math.random() - 0.5) * jolt * 0.8;
    camera.position.z += (Math.random() - 0.5) * jolt;
  }

  sky.position.copy(camera.position);
  ui.setUnderwater(headWet);
  audio.setUnderwater(headWet);
  setUnderwater(headWet, dt);
  ui.setHotbar(game.inventory, game.selected);
  ui.setTide(game.tide);
  if (game.rules.pearls > lastPearls) {
    lastPearls = game.rules.pearls;
    ui.flash();
  }
  ui.setPearls(game.rules.pearls);
  ui.setScore(game.score);
  ui.setBreath(game.rules.breathPct, headWet, game.rules.over);
  ui.toast(game.takeMessage());

  renderer.render(scene, camera);
}

requestAnimationFrame(frame);
