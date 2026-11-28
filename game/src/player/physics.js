// The body on the island: a box that falls, walks, jumps and cannot pass through a block.
// Each frame's motion is split into short steps along one axis at a time, so a fast fall or a
// run into a cliff stops exactly on the face it hit instead of inside it.

import { PLAYER } from '../config.js';

const EPS = 1e-4;
const MAX_STEP = 0.18;

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    z: spawn.z,
    vx: 0,
    vy: 0,
    vz: 0,
    onGround: false,
    inWater: false,
    width: PLAYER.width,
    height: PLAYER.height,
    eye: PLAYER.eyeHeight,
  };
}

/** The player's box, used by collisions and by the check that stops blocks being placed inside it. */
export function playerBox(player) {
  const half = player.width / 2;
  return {
    minX: player.x - half,
    maxX: player.x + half,
    minY: player.y + 0.001,
    maxY: player.y + player.height - 0.001,
    minZ: player.z - half,
    maxZ: player.z + half,
  };
}

export function updatePlayer(world, player, dt, move, jump, inWater = false) {
  // Water changes everything about the body: slower strokes, a slow sink, and Space becomes a
  // kick upward instead of a jump. Air is the only way to get your head back above the line.
  const speed = inWater ? PLAYER.swimSpeed : move.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const targetX = move.x * speed;
  const targetZ = move.z * speed;
  const grip = inWater ? 6 : player.onGround ? 16 : 4.5;
  const blend = Math.min(1, dt * grip);
  player.vx += (targetX - player.vx) * blend;
  player.vz += (targetZ - player.vz) * blend;

  player.inWater = inWater;
  if (inWater) {
    player.vy -= PLAYER.gravity * 0.18 * dt;
    player.vy *= Math.max(0, 1 - 3 * dt);
    if (jump) player.vy = Math.min(player.vy + 17 * dt, PLAYER.swimUp);
    player.vy = Math.max(player.vy, -PLAYER.sinkSpeed);
  } else {
    if (jump && player.onGround) {
      player.vy = PLAYER.jumpSpeed;
      player.onGround = false;
    }
    player.vy = Math.max(player.vy - PLAYER.gravity * dt, -52);
  }

  let dx = player.vx * dt;
  let dy = player.vy * dt;
  let dz = player.vz * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / MAX_STEP));
  dx /= steps;
  dy /= steps;
  dz /= steps;

  player.onGround = false;
  for (let i = 0; i < steps; i += 1) {
    if (dy !== 0) moveAxis(world, player, 'y', dy);
    if (dx !== 0) moveAxis(world, player, 'x', dx);
    if (dz !== 0) moveAxis(world, player, 'z', dz);
  }
  return player;
}

/** Move on one axis and push back out of whatever solid block the new box overlaps. */
function moveAxis(world, player, axis, delta) {
  player[axis] += delta;
  const half = player.width / 2;
  const minX = Math.floor(player.x - half + EPS);
  const maxX = Math.floor(player.x + half - EPS);
  const minY = Math.floor(player.y + EPS);
  const maxY = Math.floor(player.y + player.height - EPS);
  const minZ = Math.floor(player.z - half + EPS);
  const maxZ = Math.floor(player.z + half - EPS);

  let hit = 0;
  let limit = 0;
  for (let by = minY; by <= maxY; by += 1) {
    for (let bz = minZ; bz <= maxZ; bz += 1) {
      for (let bx = minX; bx <= maxX; bx += 1) {
        if (!world.isSolid(bx, by, bz)) continue;
        if (axis === 'x') {
          const edge = delta > 0 ? bx : bx + 1;
          if (!hit || (delta > 0 ? edge < limit : edge > limit)) limit = edge;
        } else if (axis === 'y') {
          const edge = delta > 0 ? by : by + 1;
          if (!hit || (delta > 0 ? edge < limit : edge > limit)) limit = edge;
        } else {
          const edge = delta > 0 ? bz : bz + 1;
          if (!hit || (delta > 0 ? edge < limit : edge > limit)) limit = edge;
        }
        hit += 1;
      }
    }
  }
  if (!hit) return;

  if (axis === 'x') {
    player.x = delta > 0 ? limit - half - EPS : limit + half + EPS;
    player.vx = 0;
  } else if (axis === 'y') {
    if (delta > 0) {
      player.y = limit - player.height - EPS;
    } else {
      player.y = limit + EPS;
      player.onGround = true;
    }
    player.vy = 0;
  } else {
    player.z = delta > 0 ? limit - half - EPS : limit + half + EPS;
    player.vz = 0;
  }
}
