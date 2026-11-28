// Numbers the whole engine agrees on: the island's size, the sea it sits in, and how the
// body that walks it moves. Kept in one file so tuning one thing never means hunting it down.

export const WORLD = {
  size: 96,          // blocks on a side
  height: 64,        // vertical blocks stored per column
  chunk: 16,         // blocks on a chunk's side
  seaLevel: 14,      // the tide's starting height
  tideRate: 0.012,   // blocks the sea climbs per second
  tideCeiling: 34,   // where the climb stops for now
};

export const PLAYER = {
  width: 0.62,
  height: 1.8,
  eyeHeight: 1.62,
  walkSpeed: 4.6,
  sprintSpeed: 7.2,
  jumpSpeed: 8.4,
  gravity: 26,
  reach: 6,
  spawnClear: 6,
};

export const RENDER = {
  fogNear: 58,
  fogFar: 165,
  fov: 74,
  skyTop: 0x2d7f9c,
  skyHorizon: 0xd7ece7,
  fogColor: 0xbfe0dc,
};

export const HOTBAR = [1, 2, 4, 5, 7]; // sand, grass, stone, driftwood, sunstone
export const STARTING_STOCK = { 1: 8, 2: 8, 4: 8, 5: 6, 7: 2 };
