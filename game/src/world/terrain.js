// Builds the island from a seed: a low dome of grass hills and slate cores sitting in a shallow
// lagoon, ringed with warm sand, dotted with driftwood trees, and surrounded by six pearl sites.
// One pass of noise decides a height per column; a second pass builds the column; a third cuts the
// treasure into the lagoon bed.

import { GRASS, LEAVES, LOG, SAND, DIRT, STONE } from './blocks.js';
import { createNoise, createRandom } from './random.js';
import { World } from './chunks.js';
import { carvePearlSites, pearlSites } from './pearls.js';

const smoothstep = (edge0, edge1, value) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Generate the island into a fresh World and report where the player should stand. */
export function generateIsland(seed, size, height) {
  const world = new World(size, height);
  const noise = createNoise(seed);
  const rng = createRandom(seed ^ 0x51ed270b);
  const heights = new Int16Array(size * size);
  const centre = size / 2;
  const radius = size * 0.3;

  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5 - centre) / radius;
      const dz = (z + 0.5 - centre) / radius;
      // Noise pushed through the coastline's distance, so the shore is ragged, not a circle.
      const wobble = (noise.fbm(x * 0.05 + 11, z * 0.05 + 7, 2) - 0.5) * 0.2;
      const distance = Math.hypot(dx, dz) + wobble;
      const lift = 1 - smoothstep(0.66, 1.0, distance);
      const hills = noise.fbm(x * 0.035, z * 0.035, 5);
      const peaks = Math.pow(noise.fbm(x * 0.015 + 31, z * 0.015 - 17, 3), 2.4);
      const rolling = (noise.fbm(x * 0.1, z * 0.1, 3) - 0.5) * 4.5 * lift;
      const detail = (noise.noise(x * 0.22, z * 0.22) - 0.5) * 2.2 * lift
        + (noise.noise(x * 0.47 + 9, z * 0.47 - 4) - 0.5) * 1.3 * lift;
      // Outside the island the bed dips and rises a little, so the lagoon has depth to dive in.
      const bed = Math.max(0, (noise.fbm(x * 0.055 + 71, z * 0.055 - 29, 3) - 0.35) * 2.4) * (1 - lift);
      const raw = 1.4 + lift * (3 + hills * 11 + peaks * 14) + rolling + detail - bed;
      heights[z * size + x] = Math.max(0, Math.min(27, Math.round(raw)));
    }
  }

  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      const h = heights[z * size + x];
      const beach = h <= 5;
      for (let y = 0; y <= h; y += 1) {
        const depth = h - y;
        let id;
        if (depth === 0) id = beach ? SAND : GRASS;
        else if (depth <= 2) id = beach ? SAND : DIRT;
        else id = STONE;
        world.set(x, y, z, id);
      }
    }
  }

  // Trees: driftwood trunks with salt-leaf crowns, only on dry grass and never on the peaks.
  let trees = 0;
  for (let z = 3; z < size - 3; z += 1) {
    for (let x = 3; x < size - 3; x += 1) {
      const h = heights[z * size + x];
      if (h < 6 || h > 15) continue;
      if (world.get(x, h, z) !== GRASS || world.get(x, h + 1, z) !== 0) continue;
      if (world.get(x, h + 2, z) !== 0) continue;
      if (rng() > 0.008) continue;
      const trunk = 4 + Math.floor(rng() * 2);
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

  // Spawn on the beach directly between the middle of the island and a pearl, two steps from the
  // water: the run starts looking at the sea you are about to lose.
  const sites = pearlSites(seed, size);
  let spawn = { x: centre, y: 14, z: centre };
  let best = Infinity;
  const heightAt = (x, z) => (x < 0 || z < 0 || x >= size || z >= size ? 0 : heights[z * size + x]);
  for (let z = 3; z < size - 3; z += 1) {
    for (let x = 3; x < size - 3; x += 1) {
      const h = heights[z * size + x];
      if (h < 4 || h > 5) continue;
      if (world.get(x, h, z) !== SAND) continue;
      if (world.get(x, h + 1, z) !== 0 || world.get(x, h + 2, z) !== 0) continue;
      const dx = x + 0.5 - centre;
      const dz = z + 0.5 - centre;
      const r = Math.hypot(dx, dz) || 1;
      const ux = dx / r;
      const uz = dz / r;
      // The next three steps outward must already be below the waterline.
      if (heightAt(Math.round(x + ux * 2), Math.round(z + uz * 2)) > 3) continue;
      for (const site of sites) {
        const sx = site.x + 0.5 - centre;
        const sz = site.z + 0.5 - centre;
        const sr = Math.hypot(sx, sz) || 1;
        const facing = (ux * sx + uz * sz) / sr;
        if (facing < 0.9) continue;
        const score = Math.abs(r - (sr - 5)) + (1 - facing) * 40;
        if (score < best) {
          best = score;
          spawn = { x: x + 0.5, y: h + 1.02, z: z + 0.5 };
        }
      }
    }
  }

  // Clear a glade around the spawn, and a wedge out to sea, so the first view is the water.
  const sx = Math.floor(spawn.x);
  const sz = Math.floor(spawn.z);
  const sy = Math.floor(spawn.y);
  const outX = spawn.x - centre;
  const outZ = spawn.z - centre;
  const reach = Math.hypot(outX, outZ);
  const viewX = reach > 2 ? outX / reach : 0.707;
  const viewZ = reach > 2 ? outZ / reach : 0.707;
  for (let dz = -16; dz <= 16; dz += 1) {
    for (let dx = -16; dx <= 16; dx += 1) {
      const r = Math.hypot(dx, dz);
      if (r > 16) continue;
      if (r > 8.5 && (dx * viewX + dz * viewZ) / r < 0.5) continue;
      for (let y = Math.max(0, sy - 6); y < Math.min(height - 1, sy + 12); y += 1) {
        const id = world.get(sx + dx, y, sz + dz);
        if (id === LOG || id === LEAVES) world.set(sx + dx, y, sz + dz, 0);
      }
    }
  }

  carvePearlSites(world, sites, seed);

  return { world, heights, spawn, trees, sites };
}
