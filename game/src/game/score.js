// The score, and nothing else: seconds survived, plus pearls (scaled by tide), plus coral, plus the
// dam bonus for dry blocks held below the line. The clock stops the instant the run ends.
import { RULES } from '../config.js';

export function createScore(initial = {}) {
  let seconds = initial.seconds || 0;
  let pearls = initial.pearls || 0;
  let pearlPoints = initial.pearlPoints || 0;
  let coral = initial.coral || 0;
  let damPoints = initial.damPoints || 0;
  let damBlocks = initial.damBlocks || 0;
  let frozen = false;

  return {
    tick(dt) { if (!frozen) seconds += dt; },
    addPearl(tide = 1) {
      pearls += 1;
      pearlPoints += RULES.pearlScore * tide;
    },
    addCoral(count = 1) { coral += count; },
    addDam(blocks, tide = 1) {
      damBlocks += blocks;
      damPoints += 10 * blocks * tide;
    },
    finish() { frozen = true; },
    get seconds() { return Math.floor(seconds); },
    get pearls() { return pearls; },
    get pearlPoints() { return pearlPoints; },
    get coral() { return coral; },
    get damPoints() { return damPoints; },
    get damBlocks() { return damBlocks; },
    get total() { return Math.floor(seconds) + pearlPoints + coral * RULES.coralScore + damPoints; },
  };
}