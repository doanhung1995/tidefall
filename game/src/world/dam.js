// The twist made visible: blocks of air below the sea line that the water cannot reach, because a
// coral or solid wall stands between them and the open sea. Every rise pays +10 points per block.
import { AIR } from './blocks.js';

export function createDam() {
  function countDryPocket(world, tide) {
    const size = world.size;
    const height = world.height;
    const tops = tide.tops;
    if (tops < 0) return 0;
    let count = 0;
    const wet = tide.wetAvailable ? tide.wetAvailable() : null;
    for (let y = 0; y <= tops; y += 1) {
      for (let z = 0; z < size; z += 1) {
        for (let x = 0; x < size; x += 1) {
          if (world.get(x, y, z) !== AIR) continue;
          // Not in the wet flood = enclosed, dry pocket below the line.
          if (!tide.isWet(x, y, z)) count += 1;
        }
      }
    }
    return count;
  }

  return { countDryPocket };
}