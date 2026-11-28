// TIDEFALL itself, apart from the DOM: owns the chunk meshes, the inventory, the block you are
// looking at, breaking and placing, and the tide that keeps climbing. main.js drives it a frame
// at a time and reads its state for the HUD.

import * as THREE from '../vendor/three.module.min.js';
import { HOTBAR, PLAYER, STARTING_STOCK, WORLD } from './config.js';
import { AIR, blockName } from './world/blocks.js';
import { playerBox } from './player/physics.js';
import { buildChunkGeometry } from './render/mesher.js';
import { raycastBlocks } from './world/raycast.js';

export function createGame({ world, spawn, scene, camera, atlas }) {
  const solidMaterial = new THREE.MeshLambertMaterial({ map: atlas.texture, vertexColors: true });
  const glowMaterial = new THREE.MeshBasicMaterial({ map: atlas.texture, vertexColors: true });

  const chunks = new Map();
  const inventory = { ...STARTING_STOCK };
  let selected = 0;
  let target = null;
  let tideSeconds = 0;
  let seaLevel = WORLD.seaLevel;
  let message = '';

  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
    new THREE.LineBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.9 }),
  );
  outline.visible = false;
  scene.add(outline);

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
    const { solid, glow } = buildChunkGeometry(world, cx, cz, atlas.tileRect);
    const meshes = [];
    if (solid) {
      const mesh = new THREE.Mesh(solid, solidMaterial);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);
      meshes.push(mesh);
    }
    if (glow) {
      const mesh = new THREE.Mesh(glow, glowMaterial);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);
      meshes.push(mesh);
    }
    chunks.set(key, meshes);
  }

  function rebuildAround(x, z) {
    const cx = Math.floor(x / world.chunkSize);
    const cz = Math.floor(z / world.chunkSize);
    rebuildChunk(cx, cz);
    if (x % world.chunkSize === 0) rebuildChunk(cx - 1, cz);
    if (x % world.chunkSize === world.chunkSize - 1) rebuildChunk(cx + 1, cz);
    if (z % world.chunkSize === 0) rebuildChunk(cx, cz - 1);
    if (z % world.chunkSize === world.chunkSize - 1) rebuildChunk(cx, cz + 1);
  }

  for (let cz = 0; cz < world.chunkCount; cz += 1) {
    for (let cx = 0; cx < world.chunkCount; cx += 1) rebuildChunk(cx, cz);
  }

  const lookDir = new THREE.Vector3();

  function updateTarget() {
    camera.getWorldDirection(lookDir);
    const origin = camera.position;
    target = raycastBlocks(world, origin, lookDir, PLAYER.reach);
    if (target) {
      outline.visible = true;
      outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
    } else {
      outline.visible = false;
    }
  }

  function breakBlock() {
    if (!target) return false;
    const { x, y, z, id } = target;
    world.set(x, y, z, AIR);
    inventory[id] = (inventory[id] ?? 0) + 1;
    rebuildAround(x, z);
    target = null;
    outline.visible = false;
    if (id === 7) message = 'Sunstone recovered';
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
    if (!target) return false;
    const x = target.x + target.normalX;
    const y = target.y + target.normalY;
    const z = target.z + target.normalZ;
    if (!world.inBounds(x, y, z)) return false;
    if (world.get(x, y, z) !== AIR) return false;
    const id = HOTBAR[selected];
    if ((inventory[id] ?? 0) <= 0) {
      message = `No ${blockName(id)} left`;
      return false;
    }
    if (placementInsidePlayer(x, y, z, player)) return false;
    world.set(x, y, z, id);
    inventory[id] -= 1;
    rebuildAround(x, z);
    target = null;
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

  /** One frame: climb the tide, animate the sea, refresh what the crosshair is on. */
  function update(dt, player) {
    tideSeconds += dt;
    seaLevel = Math.min(WORLD.seaLevel + tideSeconds * WORLD.tideRate, WORLD.tideCeiling);
    scene.userData.water.position.y = seaLevel;
    scene.userData.water.material.uniforms.uTime.value += dt;
    const pulse = 0.86 + Math.sin(tideSeconds * 2.2) * 0.14;
    glowMaterial.color.setRGB(pulse, pulse * 0.92, pulse * 0.72);
    updateTarget();
  }

  return {
    update,
    breakBlock,
    placeBlock,
    cycleSlot,
    selectSlot,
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
      return seaLevel;
    },
    get tideSeconds() {
      return tideSeconds;
    },
    takeMessage() {
      const text = message;
      message = '';
      return text;
    },
    spawn,
  };
}
