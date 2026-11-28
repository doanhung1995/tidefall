// The score, and nothing else: seconds survived, plus the pearls, plus every coral block the
// player's own walls grew. The clock stops the instant the run ends.

import { RULES } from '../config.js';

export function createScore() {
  let seconds = 0;
  let pearls = 0;
  let coral = 0;
  let frozen = false;

  return {
    tick(dt) {
      if (!frozen) seconds += dt;
    },
    addPearl() {
      pearls += 1;
    },
    addCoral(count = 1) {
      coral += count;
    },
    finish() {
      frozen = true;
    },
    get seconds() {
      return Math.floor(seconds);
    },
    get pearls() {
      return pearls;
    },
    get coral() {
      return coral;
    },
    get total() {
      return Math.floor(seconds) + pearls * RULES.pearlScore + coral * RULES.coralScore;
    },
  };
}
