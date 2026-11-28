// Sand underwater does not last. Any grain the sea can actually reach starts a clock the moment it
// is wet, and after a few seconds it is simply water. The beach therefore eats itself from the top
// down as the line rises, while a coral dam keeps the sand behind it dry and intact.

import { RULES } from '../config.js';
import { AIR, SAND } from './blocks.js';

const RATE = 5;           // checks per second
const ERODE_FROM = 4;     // the permanent lagoon bed below this is seabed, not beach

export function createErosion(world, tide, isProtected = () => false) {
  const timers = new Uint8Array(world.size * world.size * world.height);
  const limit = Math.max(4, Math.round(RULES.sandSeconds * RATE));
  const changed = [];
  let clock = 0;
  const columns = world.size * world.size;

  function step() {
    const tops = tide.tops;
    if (tops < ERODE_FROM) return;

    for (let col = 0; col < columns; col += 1) {
      const x = col % world.size;
      const z = (col / world.size) | 0;
      for (let y = tops; y >= ERODE_FROM; y -= 1) {
        const i = world.index(x, y, z);
        if (world.data[i] !== SAND || isProtected(x, y, z)) {
          if (timers[i] > 0) timers[i] -= 1;
          continue;
        }
        if (tide.isWet(x, y + 1, z)) {
          timers[i] += 1;
          if (timers[i] >= limit) {
            timers[i] = 0;
            world.set(x, y, z, AIR);
            changed.push({ x, y, z });
          }
        } else if (timers[i] > 0) {
          timers[i] -= 1;
        }
      }
    }
  }

  /** Run the clock and report every block that dissolved since the last call. */
  function update(dt) {
    clock += dt;
    let ran = false;
    while (clock >= 1 / RATE) {
      clock -= 1 / RATE;
      step();
      ran = true;
    }
    if (!ran || changed.length === 0) return null;
    return changed.splice(0, changed.length);
  }

  return { update };
}
