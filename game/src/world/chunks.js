// The island's block storage: one flat byte array, with chunk arithmetic on top. Chunks exist
// only as a way to rebuild a small mesh when a block changes; the data itself is one world.

import { STONE, isSolid as isSolidBlock } from './blocks.js';

export class World {
  constructor(size, height) {
    this.size = size;
    this.height = height;
    this.data = new Uint8Array(size * size * height);
    this.chunkSize = 16;
    this.chunkCount = Math.ceil(size / 16);
  }

  index(x, y, z) {
    return (y * this.size + z) * this.size + x;
  }

  inBounds(x, y, z) {
    return x >= 0 && z >= 0 && x < this.size && z < this.size && y >= 0 && y < this.height;
  }

  /** Blocks outside the island read as air, except the sea floor beneath the world. */
  get(x, y, z) {
    if (x < 0 || z < 0 || x >= this.size || z >= this.size) return 0;
    if (y < 0) return STONE;
    if (y >= this.height) return 0;
    return this.data[this.index(x, y, z)];
  }

  set(x, y, z, id) {
    if (!this.inBounds(x, y, z)) return false;
    this.data[this.index(x, y, z)] = id;
    return true;
  }

  isSolid(x, y, z) {
    return isSolidBlock(this.get(x, y, z));
  }

  chunkOf(x, z) {
    return [Math.floor(x / this.chunkSize), Math.floor(z / this.chunkSize)];
  }
}
