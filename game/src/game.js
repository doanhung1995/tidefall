// TIDEFALL itself, apart from the DOM: owns the chunk meshes, the inventory, the block you are
// looking at, breaking and placing, and every rule that acts on the world over time — the climbing
// sea, the sand it eats, the coral your walls become, the pearls and the air in your lungs.

import * as THREE from '../vendor/three.module.min.js';
import { HOTBAR, PLAYER, STARTING_STOCK, WORLD } from './config.js';
import { AIR, BLOCKS, PEARL, blockName } from './world/blocks.js';
import { createCoral } from './world/coral.js';
import { createErosion } from './world/erosion.js';
import { createPearlBeacons } from './render/beacons.js';
import { createParticles } from './render/particles.js';
import { createMaterials } from './render/materials.js';
import { createRules } from './game/rules.js';
import { createScore } from './game/score.js';
import { createTide } from './world/tide.js';
import { buildChunkGeometry } from './render/mesher.js';
import { playerBox } from './player/physics.js';
import { raycastBlocks } from './world/raycast.js';

export function createGame({ world, spawn, sites, scene, camera, water, waterMask, atlas, audio, level, startingPearls = 0, startingScore = {} }) {
  const materials = createMaterials(atlas);
  const tide = createTide(world, level || {});
  const score = createScore(startingScore);
  const rules = createRules({ tide, score, startingPearls, tideMultiplier: (level?.id || 1) });
  const coral = createCoral(world, tide);
  const erosion = createErosion(world, tide, (x, y, z) => coral.isPending(x, y, z));
  const beacons = createPearlBeacons(scene, sites);
  const particles = createParticles(scene);

  const chunks = new Map();
  const dirty = new Set();
  const inventory = { ...STARTING_STOCK };
  const queue = [];
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
    new THREE.LineBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.9 }),
  );
  outline.visible = false;
  scene.add(outline);

  let selected = 0;
  let target = null;
  let maskVersion = -1;
  let clock = 0;

  function say(text) {
    if (!text) return;
    queue.push(text);
    if (queue.length > 2) queue.shift();
  }

  function chunkKey(cx, cz) {
    return `${cx},${cz}`;
  }

  function rebuildChunk(cx, cz) {
    if (cx < 0 || cz < 0 || cx >= world.chunkCount || cz >= world.chunkCount) return;
    const key = chunkKey(cx, cz);
    const old = chunks.get(key);
    if (old) {
      for (const mesh of old) {
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
    }
    const geometry = buildChunkGeometry(world, cx, cz, atlas.tileRect);
    const meshes = [];
    for (const [geo, material] of [
      [geometry.solid, materials.solid],
      [geometry.coral, materials.coral],
      [geometry.glow, materials.glow],
    ]) {
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, material);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);
      meshes.push(mesh);
    }
    chunks.set(key, meshes);
  }

  function touch(x, z) {
    const chunk = world.chunkSize;
    const cx = Math.floor(x / chunk);
    const cz = Math.floor(z / chunk);
    const mark = (ax, az) => dirty.add(chunkKey(ax, az));
    mark(cx, cz);
    if (x % chunk === 0) mark(cx - 1, cz);
    if (x % chunk === chunk - 1) mark(cx + 1, cz);
    if (z % chunk === 0) mark(cx, cz - 1);
    if (z % chunk === chunk - 1) mark(cx, cz + 1);
  }

  function flush() {
    for (const key of dirty) {
      const [cx, cz] = key.split(',').map(Number);
      rebuildChunk(cx, cz);
    }
    dirty.clear();
  }

  for (let cz = 0; cz < world.chunkCount; cz += 1) {
    for (let cx = 0; cx < world.chunkCount; cx += 1) rebuildChunk(cx, cz);
  }

  const lookDir = new THREE.Vector3();

  function updateTarget() {
    camera.getWorldDirection(lookDir);
    target = raycastBlocks(world, camera.position, lookDir, PLAYER.reach);
    if (target) {
      outline.visible = true;
      outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
    } else {
      outline.visible = false;
    }
  }

  function breakBlock() {
    if (!target || !rules.playing) return false;
    const { x, y, z, id } = target;
    const def = BLOCKS[id];

    if (def?.unbreakable) {
      say('Coral holds. Build around it.');
      return false;
    }

    if (def?.pearl) {
      world.set(x, y, z, AIR);
      touch(x, z);
      const { count, fell, spare } = rules.collectPearl();
      beacons.hide(x, z);
      particles.emit(x + 0.5, y + 0.6, z + 0.5, {
        count: 42, color: 0xd2f8ff, speed: 3.4, up: 2.8, size: 0.2, life: 1.5, spread: 0.5,
      });
      audio?.play('pearl');
      tide.markDirty();
      say(
        count >= WORLD.pearls
          ? 'The Tide Bell rings!'
          : fell > 0
            ? 'Pearl found! The tide falls back.'
            : `Pearl found! The sea stalls for ${spare * WORLD.pearlDelay} s.`,
      );
      target = null;
      outline.visible = false;
      return true;
    }

    world.set(x, y, z, AIR);
    coral.forget(x, y, z);
    audio?.play('dig');
    inventory[id] = (inventory[id] ?? 0) + 1;
    touch(x, z);
    tide.markDirty();
    target = null;
    outline.visible = false;
    return true;
  }

  function placementInsidePlayer(x, y, z, player) {
    const box = playerBox(player);
    return (
      box.maxX > x && box.minX < x + 1 &&
      box.maxY > y && box.minY < y + 1 &&
      box.maxZ > z && box.minZ < z + 1
    );
  }

  function placeBlock(player) {
    if (!target || !rules.playing) return false;
    const x = target.x + target.normalX;
    const y = target.y + target.normalY;
    const z = target.z + target.normalZ;
    if (!world.inBounds(x, y, z)) return false;
    if (world.get(x, y, z) !== AIR) return false;
    const id = HOTBAR[selected];
    if ((inventory[id] ?? 0) <= 0) {
      say(`No ${blockName(id)} left`);
      return false;
    }
    if (placementInsidePlayer(x, y, z, player)) return false;
    world.set(x, y, z, id);
    inventory[id] -= 1;
    audio?.play('place');
    coral.planted(x, y, z);
    touch(x, z);
    tide.markDirty();
    target = null;
    outline.visible = false;
    return true;
  }

  function cycleSlot(step) {
    if (!step) return;
    const count = HOTBAR.length;
    selected = ((selected + (step % count)) + count) % count;
  }

  function selectSlot(index) {
    if (index >= 0 && index < HOTBAR.length) selected = index;
  }

  /** One frame of the world's own life, then whatever the crosshair is on. */
  function update(dt, player, headWet) {
    clock += dt;
    tide.update(dt);
    if (tide.rose) {
      say(`The sea rises — ${tide.target} m`);
      audio?.play('tide');
    }

    if (tide.version !== maskVersion) {
      maskVersion = tide.version;
      waterMask.upload(tide.mask);
    }
    // A few centimetres under the tide height: the surface then never sits exactly on a block
    // top, which is what painted those flat white plates along the shoreline.
    water.mesh.position.y = tide.level - 0.04;

    const dissolved = erosion.update(dt);
    if (dissolved) {
      for (const block of dissolved) {
        touch(block.x, block.z);
        particles.emit(block.x + 0.5, block.y + 1.0, block.z + 0.5, {
          count: 5, color: 0xc3ece6, speed: 1.4, up: 2.0, size: 0.13, life: 1.0, spread: 0.3,
        });
      }
      audio?.play('splash');
      tide.markDirty();
    }

    const grown = coral.update(dt);
    if (grown.length > 0) {
      for (const block of grown) {
        touch(block.x, block.z);
        score.addCoral(1);
        particles.emit(block.x + 0.5, block.y + 0.7, block.z + 0.5, {
          count: 14, color: 0xffb2c4, speed: 1.7, up: 1.5, size: 0.17, life: 1.2, spread: 0.4,
        });
      }
      audio?.play('coral');
      tide.markDirty();
      say(grown.length > 1 ? `${grown.length} blocks turned to coral.` : 'Your wall turned to coral.');
    }

    flush();
    particles.update(dt);
    rules.update(dt, headWet);
    materials.tick(clock);
    beacons.tick(clock);
    updateTarget();
  }

  /** A staging hook: rebuild every chunk after blocks were written straight into the world. */
  function forceRebuild() {
    for (let cz = 0; cz < world.chunkCount; cz += 1) {
      for (let cx = 0; cx < world.chunkCount; cx += 1) rebuildChunk(cx, cz);
    }
    dirty.clear();
  }

  return {
    update,
    forceRebuild,
    breakBlock,
    placeBlock,
    cycleSlot,
    selectSlot,
    tide,
    rules,
    score,
    particles,
    sites,
    spawn,
    get selected() {
      return selected;
    },
    get inventory() {
      return inventory;
    },
    get target() {
      return target;
    },
    get seaLevel() {
      return tide.level;
    },
    takeMessage() {
      return queue.shift() ?? '';
    },
  };
}
