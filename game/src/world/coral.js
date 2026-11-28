// Anything the player puts in the water takes root. A placed block that touches open water starts
// blooming straight away; five seconds later it is living coral: unbreakable, watertight, and
// scored. Wall a pocket off before the bloom finishes and the sea cannot follow you in.

import { RULES } from '../config.js';
import { AIR, CORAL } from './blocks.js';

export function createCoral(world, tide) {
  const pending = new Map(); // block index -> { x, y, z, t }

  function planted(x, y, z) {
    if (!world.inBounds(x, y, z)) return;
    pending.set(world.index(x, y, z), { x, y, z, t: 0 });
  }

  function forget(x, y, z) {
    pending.delete(world.index(x, y, z));
  }

  /** Freshly placed blocks are spared the sand's clock: they are about to become coral. */
  function isPending(x, y, z) {
    return pending.has(world.index(x, y, z));
  }

  /** Advance every bloom; report the blocks that just turned. */
  function update(dt) {
    const grown = [];
    for (const [key, block] of pending) {
      const current = world.get(block.x, block.y, block.z);
      if (current === CORAL) {
        pending.delete(key);
        continue;
      }
      if (current === AIR) {
        pending.delete(key);
        continue;
      }
      if (tide.touchesWater(block.x, block.y, block.z)) block.t += dt;
      else block.t = Math.max(0, block.t - dt * 0.5);
      if (block.t >= RULES.coralSeconds) {
        world.set(block.x, block.y, block.z, CORAL);
        pending.delete(key);
        grown.push(block);
      }
    }
    return grown;
  }

  return {
    planted,
    forget,
    isPending,
    update,
    get growing() {
      return pending.size;
    },
  };
}
