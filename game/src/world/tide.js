// The sea itself: where its surface stands, when it climbs next, and which cells it has actually
// reached. Water arrives from beyond the island's edge, so the wetness flood only spreads through
// open air: a coral wall genuinely holds it back, and a sealed pocket below the line stays dry.

import { WORLD } from '../config.js';
import { AIR } from './blocks.js';

export function createTide(world, options = {}) {
  const size = world.size;
  const riseSeconds = options.riseSeconds ?? WORLD.riseSeconds;
  const riseAccel = options.riseAccel ?? WORLD.riseAccel;
  const minRiseSeconds = options.minRiseSeconds ?? WORLD.minRiseSeconds;
  const height = world.height;
  const area = size * size;

  let level = WORLD.seaStart;   // the animated surface height
  let target = WORLD.seaStart;  // the whole-number height the sea is climbing toward
  let rises = 0;
  let nextIn = delayFor(0);
  let tops = Math.floor(level - 0.02);
  let rose = false;

  const wet = new Uint8Array(area * height);
  const queue = new Int32Array(area * height);
  const mask = new Uint8Array(area); // 1 where the water surface is open, per column
  let dirty = true;
  let sinceWet = 0;
  let version = 0;

  function delayFor(index) {
    return Math.max(
      minRiseSeconds,
      riseSeconds * Math.pow(riseAccel, Math.max(0, index)),
    );
  }

  const index = (x, y, z) => (y * size + z) * size + x;

  /** Flood the sea in from the map's edge through air, then note which columns show water. */
  function rebuildWet() {
    tops = Math.max(0, Math.floor(level - 0.02));
    wet.fill(0);
    let head = 0;
    let tail = 0;

    const seed = (x, y, z) => {
      if (world.get(x, y, z) !== AIR) return;
      const i = index(x, y, z);
      if (wet[i]) return;
      wet[i] = 1;
      queue[tail++] = i;
    };

    for (let y = 0; y <= tops; y += 1) {
      for (let z = 0; z < size; z += 1) {
        seed(0, y, z);
        seed(size - 1, y, z);
      }
      for (let x = 0; x < size; x += 1) {
        seed(x, y, 0);
        seed(x, y, size - 1);
      }
    }

    while (head < tail) {
      const i = queue[head++];
      const x = i % size;
      const z = ((i / size) | 0) % size;
      const y = (i / area) | 0;
      if (x > 0) seed(x - 1, y, z);
      if (x < size - 1) seed(x + 1, y, z);
      if (z > 0) seed(x, y, z - 1);
      if (z < size - 1) seed(x, y, z + 1);
      if (y > 0) seed(x, y - 1, z);
      if (y < tops) seed(x, y + 1, z);
    }

    mask.fill(0);
    if (tops >= 0) {
      const base = tops * area;
      for (let c = 0; c < area; c += 1) if (wet[base + c]) mask[c] = 1;
    }
    dirty = false;
    sinceWet = 0;
    version += 1;
  }

  /** One frame: advance the clock, climb a block when it is due, ease the surface toward it. */
  function update(dt) {
    rose = false;
    nextIn -= dt;
    if (nextIn <= 0) {
      target += 1;
      rises += 1;
      nextIn = delayFor(rises);
      rose = true;
    }
    if (level !== target) {
      const step = 2.2 * dt;
      level = target > level ? Math.min(target, level + step) : Math.max(target, level - step);
      dirty = true;
    }
    sinceWet += dt;
    if (dirty || sinceWet > 0.6) rebuildWet();
  }

  /**
   * A pearl pulls the sea back down and buys the diver more time. Near the floor the sea cannot give
   * the blocks back, so whatever it cannot absorb becomes a stall on the next rise instead: every
   * pearl visibly costs the sea something.
   */
  function pushBack(blocks) {
    const before = target;
    target = Math.max(WORLD.seaFloor, target - blocks);
    const fell = Math.max(0, before - target);
    const spare = Math.max(0, blocks - fell);
    rises = Math.max(0, rises - fell);
    nextIn = delayFor(rises) + spare * WORLD.pearlDelay;
    dirty = true;
    return { fell, spare };
  }

  /** A staging hook: put the sea at a height, as if the run had already reached it. */
  function stage(levelValue, risesValue = rises) {
    level = Math.max(WORLD.seaFloor, levelValue);
    target = level;
    rises = risesValue;
    nextIn = delayFor(rises);
    dirty = true;
  }

  /** True when this cell is open water: air, below the surface, and reachable from the open sea. */
  function isWet(x, y, z) {
    if (y < 0 || y > tops) return false;
    if (x < 0 || z < 0 || x >= size || z >= size) return true;
    if (world.get(x, y, z) !== AIR) return false;
    return wet[index(x, y, z)] === 1;
  }

  /** True when any face of this block touches open water. */
  function touchesWater(x, y, z) {
    return (
      isWet(x + 1, y, z) || isWet(x - 1, y, z) ||
      isWet(x, y + 1, z) || isWet(x, y - 1, z) ||
      isWet(x, y, z + 1) || isWet(x, y, z - 1)
    );
  }

  function isHeadWet(position) {
    return isWet(Math.floor(position.x), Math.floor(position.y), Math.floor(position.z));
  }

  /** Anything from the knees down is enough to swim. */
  function isBodyWet(player) {
    return (
      isWet(Math.floor(player.x), Math.floor(player.y + 0.35), Math.floor(player.z)) ||
      isWet(Math.floor(player.x), Math.floor(player.y + 0.9), Math.floor(player.z))
    );
  }

  return {
    update,
    stage,
    pushBack,
    isWet,
    touchesWater,
    isHeadWet,
    isBodyWet,
    markDirty() {
      dirty = true;
    },
    get level() {
      return level;
    },
    get target() {
      return target;
    },
    get tops() {
      return tops;
    },
    get nextIn() {
      return Math.max(0, nextIn);
    },
    get rises() {
      return rises;
    },
    get rose() {
      return rose;
    },
    get mask() {
      return mask;
    },
    get version() {
      return version;
    },
    get size() {
      return size;
    },
  };
}
