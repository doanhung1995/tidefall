// Numbers the whole engine agrees on: the island's size, the sea that swallows it, and how the
// body in it moves. Kept in one file so tuning one thing never means hunting it down.

export const WORLD = {
  size: 96,          // blocks on a side
  height: 64,        // vertical blocks stored per column
  chunk: 16,         // blocks on a chunk's side
  seaStart: 3,       // where the water begins
  riseSeconds: 40,   // the first wait between one-block rises
  riseAccel: 0.93,   // every rise shortens the next wait by 7%
  minRiseSeconds: 9, // the sea never waits less than this
  seaFloor: 2,       // the lowest a pearl can push the water to
  pearlPush: 2,      // blocks a pearl pushes the sea down
  pearlDelay: 8,     // seconds the sea stalls for each block it cannot give back
  pearls: 6,
};

export const PLAYER = {
  width: 0.62,
  height: 1.8,
  eyeHeight: 1.62,
  walkSpeed: 4.4,
  sprintSpeed: 6.6,
  jumpSpeed: 8.2,
  gravity: 26,
  reach: 6,
  swimSpeed: 3.1,    // horizontal speed while the body is in water
  swimUp: 4.1,       // upward speed holding Space in water
  sinkSpeed: 1.6,    // how fast a still body settles under water
};

export const RULES = {
  breath: 12,        // seconds of air, start to finish
  breathRefill: 4,   // how many times faster air comes back above the surface
  coralSeconds: 5,   // how long a placed block takes to bloom into coral
  sandSeconds: 5,    // how long submerged sand lasts before it dissolves
  pearlScore: 150,
  coralScore: 5,
};

export const RENDER = {
  fogNear: 54,
  fogFar: 158,
  fov: 74,
  // A late warm sun: indigo overhead, apricot at the waterline, and haze that leans peach.
  skyTop: 0x232c56,
  skyHorizon: 0xffb27a,
  skyGlow: 0xffd9a4,
  sunColor: 0xfff0cd,
  fogColor: 0xe7b18d,
  sunDir: [-0.58, 0.3, -0.76],
};

export const HOTBAR = [1, 2, 4, 5, 6]; // sand, tide grass, slate, driftwood, salt leaves
export const STARTING_STOCK = { 1: 14, 2: 10, 4: 10, 5: 8, 6: 6 };
