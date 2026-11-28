// Builds the island from a seed: a dome of grass hills and slate cores dropped into the sea,
// ringed with warm sand, dotted with driftwood trees, and flecked with rare sunstone on the
// high hilltops. One pass of noise decides a height per column; a second pass builds the column.

import { GRASS, LEAVES, LOG, SAND, DIRT, STONE, SUNSTONE } from './blocks.js';
import { createNoise, createRandom } from './random.js';
import { World } from './chunks.js';

const smoothstep = (edge0, edge1, value) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Generate the island into a fresh World and report where the player should stand. */
export function generateIsland(seed, size, height, seaLevel) {
  const world = new World(size, height);
  const noise = createNoise(seed);
  const rng = createRandom(seed ^ 0x51ed270b);
  const heights = new Int16Array(size * size);
  const centre = size / 2;
  const radius = size * 0.47;

  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5 - centre) / radius;
      const dz = (z + 0.5 - centre) / radius;
      // Noise pushed through the coastline's distance, so the shore is ragged, not a circle.
      const wobble = (noise.fbm(x * 0.07 + 11, z * 0.07 + 7, 2) - 0.5) * 0.16;
      const distance = Math.hypot(dx, dz) + wobble;
      const lift = 1 - smoothstep(0.4, 1.0, distance);
      const hills = noise.fbm(x * 0.03, z * 0.03, 5);
      const peaks = Math.pow(noise.fbm(x * 0.012 + 31, z * 0.012 - 17, 3), 2.0);
      const rolling = (noise.fbm(x * 0.085, z * 0.085, 3) - 0.5) * 7 * lift;
      const detail = (noise.noise(x * 0.17, z * 0.17) - 0.5) * 2.2 * lift;
      const raw = seaLevel - 5 + lift * (4 + hills * 12 + peaks * 11) + rolling + detail;
      heights[z * size + x] = Math.max(3, Math.min(28, Math.round(raw)));
    }
  }

  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      const h = heights[z * size + x];
      const beach = h <= seaLevel + 2;
      for (let y = 0; y <= h; y += 1) {
        const depth = h - y;
        let id;
        if (depth === 0) id = beach ? SAND : GRASS;
        else if (depth <= (beach ? 2 : 3)) id = beach ? SAND : DIRT;
        else id = STONE;
        world.set(x, y, z, id);
      }
    }
  }

  // Sunstone: rare amber veins that break the surface on the highest hills, so they are seen
  // before they are mined. A cluster exposes one block and hides two or three beneath it.
  let sunstone = 0;
  for (let z = 1; z < size - 1; z += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const h = heights[z * size + x];
      if (h < seaLevel + 7 || world.get(x, h, z) !== GRASS) continue;
      if (rng() > 0.02) continue;
      // A small glowing cairn on the hilltop, with one more seam hidden in the earth below it.
      const spread = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < spread; i += 1) {
        const sx = x + Math.round((rng() - 0.5) * 2);
        const sz = z + Math.round((rng() - 0.5) * 2);
        if (world.get(sx, h, sz) !== GRASS || world.get(sx, h + 1, sz) !== 0) continue;
        world.set(sx, h + 1, sz, SUNSTONE);
        if (rng() < 0.45) world.set(sx, h + 2, sz, SUNSTONE);
        world.set(sx, h - 1, sz, SUNSTONE);
        sunstone += 2;
      }
    }
  }

  // Trees: driftwood trunks with salt-leaf crowns, only on dry grass and never on the peaks.
  let trees = 0;
  for (let z = 3; z < size - 3; z += 1) {
    for (let x = 3; x < size - 3; x += 1) {
      const h = heights[z * size + x];
      if (h < seaLevel + 3 || h > seaLevel + 10) continue;
      if (world.get(x, h, z) !== GRASS || world.get(x, h + 1, z) !== 0) continue;
      if (world.get(x, h + 2, z) !== 0) continue;
      if (rng() > 0.009) continue;
      const trunk = 5 + Math.floor(rng() * 2);
      for (let i = 1; i <= trunk; i += 1) world.set(x, h + i, z, LOG);
      const crown = h + trunk;
      for (let dy = -2; dy <= 2; dy += 1) {
        const r = dy >= -1 && dy <= 1 ? 2 : 1;
        for (let dz = -r; dz <= r; dz += 1) {
          for (let dx = -r; dx <= r; dx += 1) {
            if (dx * dx + dz * dz > r * r + 1) continue;
            if (dx === 0 && dz === 0 && dy < 1) continue;
            if (world.get(x + dx, crown + dy, z + dz) === 0) world.set(x + dx, crown + dy, z + dz, LEAVES);
          }
        }
      }
      trees += 1;
    }
  }

  // Spawn on the highest dry grass near the middle of the island.
  let spawn = { x: centre, y: seaLevel + 8, z: centre };
  let best = -1;
  for (let z = Math.floor(centre - 10); z <= centre + 10; z += 1) {
    for (let x = Math.floor(centre - 10); x <= centre + 10; x += 1) {
      const h = heights[z * size + x];
      if (world.get(x, h, z) !== GRASS) continue;
      if (world.get(x, h + 1, z) !== 0 || world.get(x, h + 2, z) !== 0) continue;
      if (h > best) {
        best = h;
        spawn = { x: x + 0.5, y: h + 1.02, z: z + 0.5 };
      }
    }
  }

  // Clear a small glade around the spawn so the first view is the island, not a canopy.
  const sx = Math.floor(spawn.x);
  const sz = Math.floor(spawn.z);
  const sy = Math.floor(spawn.y);
  for (let dz = -7; dz <= 7; dz += 1) {
    for (let dx = -7; dx <= 7; dx += 1) {
      if (Math.hypot(dx, dz) > 7.2) continue;
      for (let y = sy; y < Math.min(height - 1, sy + 9); y += 1) {
        const id = world.get(sx + dx, y, sz + dz);
        if (id === LOG || id === LEAVES) world.set(sx + dx, y, sz + dz, 0);
      }
    }
  }

  return { world, heights, spawn, sunstone, trees };
}
