// Boot and the one loop. Builds the island from its seed, wires the renderer, controls, game and
// HUD together, and drives fixed-size frames. Levels advance every two pearls on fresh islands.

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
import { LEVELS } from './levels/levels.js';
import {
  loadProgress, saveProgress, resetProgress, startLevel, getState, setState,
} from './levels/progression.js';
import { createKeeper } from './actors/keeper.js';
import { createEels } from './actors/eels.js';
import { createHearts } from './game/hearts.js';
import { createBanner } from './ui/banner.js';
import { createObjective } from './ui/objective.js';
import { createMinimap } from './ui/minimap.js';
import { createDam } from './world/dam.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const baseSeed = Number.isInteger(seedParam) ? seedParam : 20261128;
let levelParam = Number.parseInt(params.get('level') ?? '1', 10);
const shotParam = params.get('shot');
if (shotParam === 'hero') levelParam = 2;
if (shotParam === 'dive' || shotParam === 'end') levelParam = 3;

// Carryover state from a previous tide, or a fresh run.
let progress = loadProgress();
if (!progress || progress.baseSeed !== baseSeed || levelParam === 1 || shotParam) {
  progress = resetProgress(baseSeed);
}
const level = startLevel(levelParam, baseSeed);
const levelSeed = baseSeed + (level.id - 1) * 7919;

const canvas = document.getElementById('game');
const { world, spawn, sites, heights } = generateIsland(levelSeed, WORLD.size, WORLD.height);
const { renderer, scene, camera, water, waterMask, sky, setUnderwater, setAirFog, setMurk, sun, hemi } = createScene(canvas, WORLD.size);
const atlas = createBlockAtlas();
const player = createPlayer(spawn);
const audio = createAudio();

let state = 'title'; // 'title' | 'playing' | 'paused' | 'won' | 'lost'
let lastTime = performance.now();
let shake = 0;
let lastPearls = progress.totalPearls || 0;
let lastCoral = progress.scoreCoral || 0;
let seaCloseSpoken = false;
let firstCoralSpoken = false;
let firstPearlSpoken = (progress.totalPearls || 0) > 0;
let advancing = false;

const hearts = createHearts(progress.hearts ?? 3);
const banner = createBanner(audio);
const objective = createObjective();
const minimap = createMinimap();
const dam = createDam();

const controls = createControls(canvas, camera, {
  onLockChange(locked) {
    if (state === 'won' || state === 'lost') return;
    if (locked) {
      if (state === 'title') lookAtNearestPearl();
      state = 'playing';
      ui.hideOverlay();
      if (!introShown) {
        introShown = true;
        ui.toast(level.intro);
        keeper.speak('levelStart');
        const intro = document.createElement('div');
        intro.style.position = 'fixed';
        intro.style.inset = '0';
        intro.style.display = 'flex';
        intro.style.alignItems = 'center';
        intro.style.justifyContent = 'center';
        intro.style.zIndex = '20';
        intro.style.background = 'rgba(6, 24, 28, 0.55)';
        intro.style.pointerEvents = 'none';
        intro.innerHTML = '<div style="text-align:center;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:0.4em;text-transform:uppercase;color:#a7e8d8;opacity:0.85;">' + level.intro + '</div><div style="margin-top:10px;font-size:15px;color:#eef7f4;max-width:460px;line-height:1.5;">' + level.goal + '</div></div>';
        document.body.appendChild(intro);
        setTimeout(() => intro.remove(), 3000);
      }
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

// Highest point for the lighthouse.
let maxH = -1, hx = 0, hz = 0;
for (let z = 0; z < WORLD.size; z += 1) {
  for (let x = 0; x < WORLD.size; x += 1) {
    const h = heights ? heights[z * WORLD.size + x] : 0;
    if (h > maxH) { maxH = h; hx = x; hz = z; }
  }
}
// Build a small stone lighthouse.
for (let y = maxH + 1; y <= maxH + 5; y += 1) {
  world.set(hx, y, hz, 4); // STONE
}
const keeper = createKeeper(scene, { x: hx + 0.5, y: maxH + 6, z: hz + 0.5 });
const eels = createEels(scene, sites);

const game = createGame({
  world, spawn, sites, scene, camera, water, waterMask, atlas, audio,
  level,
  startingPearls: progress.totalPearls || 0,
  startingScore: {
    seconds: progress.scoreSeconds || 0,
    pearls: progress.scorePearls || 0,
    pearlPoints: progress.scorePearlPoints || 0,
    coral: progress.scoreCoral || 0,
    damPoints: progress.scoreDamPoints || 0,
    damBlocks: progress.scoreDamBlocks || 0,
  },
});

// Apply level palette to scene.
function applyPalette(lvl) {
  const p = lvl.palette;
  scene.fog.color.setHex(p.fogColor);
  scene.fog.near = p.fogNear;
  scene.fog.far = p.fogFar;
  setAirFog(p.fogColor, p.fogNear, p.fogFar);
  if (sky && sky.material && sky.material.uniforms) {
    const u = sky.material.uniforms;
    if (u.uTop) u.uTop.value.setHex(p.skyTop);
    if (u.uHorizon) u.uHorizon.value.setHex(p.skyHorizon);
    if (u.uGlow) u.uGlow.value.setHex(p.skyGlow);
    if (u.uSun) u.uSun.value.setHex(p.sunColor);
    if (u.uSunDir) u.uSunDir.value.set(...p.sunDir).normalize();
  }
  if (sun) {
    sun.color.setHex(p.sunColor);
    const [sx, sy, sz] = p.sunDir;
    sun.position.set(sx * 120, sy * 120, sz * 120);
    if (p.sunIntensity) sun.intensity = p.sunIntensity;
  }
  if (hemi && p.hemiIntensity) hemi.intensity = p.hemiIntensity;
  if (p.murk) setMurk(p.murk);
  if (water && water.material && water.material.uniforms) {
    // tint water slightly per level
  }
}
applyPalette(level);

document.getElementById('overlay').addEventListener('click', (event) => {
  audio.unlock();
  if (event.target.closest('button')) return;
  if (!controls.isLocked()) controls.lock();
});

window.addEventListener('keydown', (event) => {
  audio.unlock();
  if (event.code === 'Escape') {
    if (document.pointerLockElement) document.exitPointerLock();
  } else if (event.code === 'KeyM') {
    ui.toast(audio.toggle() ? 'Sound off' : 'Sound on');
  } else if (event.code === 'KeyR' && (state === 'won' || state === 'lost')) {
    window.location.reload();
  }
});

window.__tidefall = { world, player, camera, scene, game, controls, ui, spawn, sites, water, waterMask, audio, level, hearts, keeper, eels };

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
ui.setPearls(game.rules.pearls);
ui.setScore(game.score, level.id);
ui.setTide(game.tide);
ui.setBreath(1, false, false);

game.update(0, player, false);

const shot = params.get('shot');
if (shot) {
  state = 'cinema';
  try {
    stageShot(shot, { world, game, camera, controls, ui, player, level, hearts, keeper, eels, banner, objective, minimap, scene, renderer, setUnderwater, renderHearts });
  } catch (e) {
    const d = document.createElement('div');
    d.style.position='fixed'; d.style.top='0'; d.style.left='0'; d.style.zIndex='999'; d.style.color='red'; d.style.background='white'; d.style.padding='10px';
    d.textContent = 'STAGE ERROR: ' + (e && e.stack ? e.stack : e);
    document.body.appendChild(d);
    console.error('STAGE ERROR', e);
  }
}

let introShown = false;

function renderHearts() {
  const el = document.getElementById('hearts');
  if (!el) return;
  el.textContent = '\u2665 '.repeat(hearts.hearts).trim() + (hearts.hearts < hearts.max ? ' \u2661'.repeat(hearts.max - hearts.hearts) : '');
  el.style.color = '#ff8ea6';
}

function endRun(won) {
  state = won ? 'won' : 'lost';
  if (document.pointerLockElement) document.exitPointerLock();
  const before = loadBest();
  const best = saveBest(game.score.total);
  const fresh = game.score.total > 0 && game.score.total > before;
  audio.play(won ? 'win' : 'drown');
  ui.setBest(best);
  ui.showResult({
    won,
    score: game.score.total,
    best,
    fresh,
    seconds: game.score.seconds,
    pearls: game.rules.pearls,
    pearlPoints: game.score.pearlPoints,
    coral: game.score.coral,
    damPoints: game.score.damPoints,
    damBlocks: game.score.damBlocks,
    tide: level.id,
    tideName: level.name,
    tideCount: LEVELS.length,
  });
  // Reset progress for next fresh run.
  resetProgress(baseSeed);
  objective.hide();
  minimap.hide();
  keeper.hide();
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
    if (game.tide.rose) {
      shake = 0.85;
      banner.show('THE SEA CLIMBS \u00b7 ' + game.tide.target + ' M', 'tide');
      const dry = dam.countDryPocket(world, game.tide);
      if (dry > 0) {
        game.score.addDam(dry, level.id);
        setTimeout(() => banner.show('DAM HOLDING \u00b7 ' + dry + ' DRY BLOCKS', 'coral'), 900);
      }
    }
    if (action.breaks > 0) game.breakBlock();
    if (action.places > 0) game.placeBlock(player);

    // Hearts / eels.
    if (level.eels) {
      const hits = eels.update(dt, true, player, world, game.tide, hearts, () => {});
      if (hits > 0) banner.show('EEL BITE', 'splash');
      if (hits > 0 && hearts.dead) endRun(false);
    } else {
      eels.update(dt, false, player, world, game.tide, hearts, () => {});
    }

    // Keeper triggers.
    keeper.update(dt, now / 1000);
    if (game.score.coral > lastCoral) {
      banner.show('CORAL BLOOMS', 'coral');
      if (!firstCoralSpoken) {
        firstCoralSpoken = true;
        keeper.speak('firstCoral');
      }
    }
    lastCoral = game.score.coral;

    if (game.rules.pearls > lastPearls) {
      lastPearls = game.rules.pearls;
      ui.flash();
      banner.show('PEARL ' + game.rules.pearls + ' / ' + WORLD.pearls, 'pearl');
      if (!firstPearlSpoken && game.rules.pearls >= 1) {
        firstPearlSpoken = true;
        keeper.speak('firstPearl');
      }
      if (game.rules.pearls >= 6) {
        keeper.speak('lastPearl');
      }
    }

    if (!seaCloseSpoken) {
      const seaDist = Math.abs(game.tide.level - (player.y + 1));
      if (seaDist <= 1.0) {
        seaCloseSpoken = true;
        keeper.speak('seaClose');
      }
    }

    objective.set(level.intro, level.goal, game.rules.pearls - (level.id - 1) * 2, level.pearls);
    minimap.update(world, game.tide, sites, player, eels, controls.yaw());

    // Level advance every 2 pearls.
    const targetPearls = level.id * 2;
    if (!advancing && game.rules.pearls >= targetPearls && level.id < LEVELS.length) {
      advancing = true;
      setState({
        totalPearls: game.rules.pearls,
        scoreSeconds: game.score.seconds,
        scorePearls: game.score.pearls,
        scorePearlPoints: game.score.pearlPoints,
        scoreCoral: game.score.coral,
        scoreDamPoints: game.score.damPoints,
        scoreDamBlocks: game.score.damBlocks,
        hearts: hearts.hearts,
      });
      saveProgress(getState());
      window.location.href = '?level=' + (level.id + 1) + '&seed=' + baseSeed;
    }

    if (game.rules.over) {
      endRun(game.rules.state === 'won');
    }
    if (hearts.dead) endRun(false);
  } else {
    water.material.uniforms.uTime.value += dt * 0.7;
    if (state === 'title') orbitTitleCamera(dt);
    headWet = game.tide.isHeadWet(camera.position);
    ui.drawLogo(now / 1000);
    keeper.update(dt, now / 1000);
  }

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
  if (state !== 'cinema') {
    ui.setHotbar(game.inventory, game.selected);
    ui.setTide(game.tide);
    ui.setPearls(game.rules.pearls);
    ui.setScore(game.score, level.id);
    ui.setBreath(game.rules.breathPct, headWet, game.rules.over);
    ui.toast(game.takeMessage());
  }
  renderHearts();

  renderer.render(scene, camera);
}

requestAnimationFrame(frame);