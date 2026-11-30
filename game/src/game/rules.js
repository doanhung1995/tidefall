// The run's rules, apart from the world: air in the lungs, pearls in the bag, and the two ways a
// run ends. Breath drains while the head is under open water (never inside a sealed coral pocket)
// and comes back quickly in air. Six pearls wake the bell; an empty lung ends the dive.

import { RULES, WORLD } from '../config.js';

export function createRules({ tide, score, startingPearls = 0, tideMultiplier = 1 }) {
  let breath = RULES.breath;
  let pearls = startingPearls;
  let state = 'playing'; // 'playing' | 'won' | 'lost'
  let lastEvent = '';

  function update(dt, headWet) {
    if (state !== 'playing') return;
    score.tick(dt);
    if (headWet) {
      breath = Math.max(0, breath - dt);
      if (breath <= 0) {
        state = 'lost';
        score.finish();
        lastEvent = 'drowned';
      }
    } else {
      breath = Math.min(RULES.breath, breath + dt * RULES.breathRefill);
    }
  }

  /** Mine a pearl: bag it, drop the sea two blocks, and wake the bell on the sixth. */
  function collectPearl() {
    if (state !== 'playing') return { count: pearls, fell: 0, spare: 0 };
    pearls += 1;
    score.addPearl(tideMultiplier);
    const push = tide.pushBack(WORLD.pearlPush);
    if (pearls >= WORLD.pearls) {
      state = 'won';
      score.finish();
      lastEvent = 'won';
    }
    return { count: pearls, ...push };
  }

  return {
    update,
    collectPearl,
    get state() {
      return state;
    },
    get playing() {
      return state === 'playing';
    },
    get over() {
      return state !== 'playing';
    },
    get breath() {
      return breath;
    },
    get breathPct() {
      return breath / RULES.breath;
    },
    get pearls() {
      return pearls;
    },
    takeEvent() {
      const event = lastEvent;
      lastEvent = '';
      return event;
    },
  };
}
