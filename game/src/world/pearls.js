// The treasure: six tide pearls set in the lagoon around the island, half of them roofed grottoes
// you have to swim into, half open reef hollows on the sea floor. Each site is carved into the
// seabed as real blocks, so water can flood it, a dam can seal it, and the pearl can be mined.

import { WORLD } from '../config.js';
import { AIR, CORAL, PEARL, STONE } from './blocks.js';
import { createRandom } from './random.js';

/** Six points evenly spaced around the island, alternating caves and open reef hollows. */
export function pearlSites(seed, size) {
  const rng = createRandom(seed ^ 0x7ea51);
  const centre = size / 2;
  const sites = [];
  for (let i = 0; i < WORLD.pearls; i += 1) {
    const angle = (i / WORLD.pearls) * Math.PI * 2 + (rng() - 0.5) * 0.55;
    const radius = size * (0.38 + rng() * 0.04);
    sites.push({
      x: Math.round(centre + Math.cos(angle) * radius),
      z: Math.round(centre + Math.sin(angle) * radius),
      kind: i % 2 === 0 ? 'grotto' : 'reef',
      angle,
    });
  }
  return sites;
}

/** The unit step from the island's middle out to this site, snapped to one axis. */
function outward(x, z, size) {
  const dx = x + 0.5 - size / 2;
  const dz = z + 0.5 - size / 2;
  if (Math.abs(dx) >= Math.abs(dz)) return { x: Math.sign(dx) || 1, z: 0 };
  return { x: 0, z: Math.sign(dz) || 1 };
}

function carveGrotto(world, site, rng) {
  const { x, z } = site;
  const out = outward(x, z, world.size);

  // A flat-topped slate outcrop, hallowed out inside.
  for (let dz = -3; dz <= 3; dz += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      if (Math.abs(dx) + Math.abs(dz) > 4) continue;
      for (let y = 1; y <= 3; y += 1) world.set(x + dx, y, z + dz, STONE);
      world.set(x + dx, 4, z + dz, rng() < 0.22 ? CORAL : STONE);
    }
  }
  for (let dz = -1; dz <= 1; dz += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let y = 1; y <= 3; y += 1) world.set(x + dx, y, z + dz, AIR);
      world.set(x + dx, 0, z + dz, STONE);
    }
  }

  // A three-wide, two-high mouth on the seaward face: swim in, surface inside the air pocket.
  const mouthX = x + out.x * 2;
  const mouthZ = z + out.z * 2;
  for (let perp = -1; perp <= 1; perp += 1) {
    for (let y = 1; y <= 2; y += 1) {
      world.set(mouthX + (out.z ? perp : 0), y, mouthZ + (out.x ? perp : 0), AIR);
    }
  }
}

function carveReef(world, site) {
  const { x, z } = site;
  // A ring of coral around a hollow in the sand, open to the sky and the diver above.
  for (let dz = -2; dz <= 2; dz += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const ring = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      if (ring) {
        if (Math.abs(dx) + Math.abs(dz) <= 3) world.set(x + dx, 2, z + dz, CORAL);
        continue;
      }
      world.set(x + dx, 2, z + dz, AIR);
      world.set(x + dx, 1, z + dz, AIR);
      world.set(x + dx, 0, z + dz, STONE);
    }
  }
}

/** Carve every site and set its pearl. Returns the sites, now with their pearl positions. */
export function carvePearlSites(world, sites, seed) {
  const rng = createRandom(seed ^ 0x9a1c3);
  for (const site of sites) {
    if (site.kind === 'grotto') carveGrotto(world, site, rng);
    else carveReef(world, site);
    world.set(site.x, 1, site.z, PEARL);
  }
  return sites;
}
