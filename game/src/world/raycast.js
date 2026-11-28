// Walks the voxel grid along a ray, cell by cell, and reports the first solid block it enters
// plus the face it entered through. That face is where a new block goes and where the outline sits.
// A clean 3D DDA, so the crosshair's block is exactly the block the click will hit.

import { isSolid } from './blocks.js';

export function raycastBlocks(world, origin, direction, maxDistance) {
  const dirX = direction.x;
  const dirY = direction.y;
  const dirZ = direction.z;
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dirX > 0 ? 1 : dirX < 0 ? -1 : 0;
  const stepY = dirY > 0 ? 1 : dirY < 0 ? -1 : 0;
  const stepZ = dirZ > 0 ? 1 : dirZ < 0 ? -1 : 0;

  const deltaX = stepX === 0 ? Infinity : Math.abs(1 / dirX);
  const deltaY = stepY === 0 ? Infinity : Math.abs(1 / dirY);
  const deltaZ = stepZ === 0 ? Infinity : Math.abs(1 / dirZ);

  let maxX = stepX === 0 ? Infinity : (stepX > 0 ? x + 1 - origin.x : origin.x - x) * deltaX;
  let maxY = stepY === 0 ? Infinity : (stepY > 0 ? y + 1 - origin.y : origin.y - y) * deltaY;
  let maxZ = stepZ === 0 ? Infinity : (stepZ > 0 ? z + 1 - origin.z : origin.z - z) * deltaZ;

  let normalX = 0;
  let normalY = 0;
  let normalZ = 0;
  let travelled = 0;

  while (travelled <= maxDistance) {
    const id = world.get(x, y, z);
    if (id !== 0 && isSolid(id)) {
      return { x, y, z, normalX, normalY, normalZ, distance: travelled, id };
    }
    if (maxX < maxY && maxX < maxZ) {
      x += stepX;
      travelled = maxX;
      maxX += deltaX;
      normalX = -stepX;
      normalY = 0;
      normalZ = 0;
    } else if (maxY < maxZ) {
      y += stepY;
      travelled = maxY;
      maxY += deltaY;
      normalX = 0;
      normalY = -stepY;
      normalZ = 0;
    } else {
      z += stepZ;
      travelled = maxZ;
      maxZ += deltaZ;
      normalX = 0;
      normalY = 0;
      normalZ = -stepZ;
    }
  }
  return null;
}
