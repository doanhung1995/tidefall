// Turns one 16x16 chunk of blocks into a mesh: only faces that touch air become quads, and every
// corner is shaded by how enclosed it is, so caves, hilltops and tree crowns read as shapes
// without shadows. Coral and pearls are split into their own meshes, since they are drawn by
// their own materials (living shader, and unlit glow).

import * as THREE from '../../vendor/three.module.min.js';
import { BLOCKS, isSolid } from '../world/blocks.js';

// Corner order is counter-clockwise seen from outside, so the triangles face the player.
const FACES = [
  { dir: [1, 0, 0], key: 'side', verts: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { dir: [-1, 0, 0], key: 'side', verts: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { dir: [0, 1, 0], key: 'top', verts: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, -1, 0], key: 'bottom', verts: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { dir: [0, 0, 1], key: 'side', verts: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { dir: [0, 0, -1], key: 'side', verts: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

const AO_LEVELS = [0.52, 0.7, 0.85, 1];

function vertexAO(side1, side2, corner) {
  if (side1 && side2) return 0;
  return 3 - (side1 + side2 + corner);
}

/** Build the geometry for the chunk at (cx, cz). */
export function buildChunkGeometry(world, cx, cz, tileRect) {
  const size = world.size;
  const chunk = world.chunkSize;
  const x0 = cx * chunk;
  const z0 = cz * chunk;
  const x1 = Math.min(x0 + chunk, size);
  const z1 = Math.min(z0 + chunk, size);

  const solid = { pos: [], norm: [], uv: [], col: [], index: [], count: 0 };
  const glow = { pos: [], norm: [], uv: [], col: [], index: [], count: 0 };
  const coral = { pos: [], norm: [], uv: [], col: [], index: [], count: 0 };

  for (let z = z0; z < z1; z += 1) {
    for (let x = x0; x < x1; x += 1) {
      for (let y = 0; y < world.height; y += 1) {
        const id = world.get(x, y, z);
        if (id === 0) continue;
        const def = BLOCKS[id];
        if (!def) continue;
        const target = def.glow ? glow : def.coral ? coral : solid;

        for (const face of FACES) {
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];
          if (isSolid(world.get(nx, ny, nz))) continue;

          const [u0, v0, u1, v1] = tileRect(def.faces[face.key]);
          const base = target.count;
          const normalAxis = face.dir[0] !== 0 ? 0 : face.dir[1] !== 0 ? 1 : 2;
          const tangentA = (normalAxis + 1) % 3;
          const tangentB = (normalAxis + 2) % 3;

          for (let v = 0; v < 4; v += 1) {
            const off = face.verts[v];
            const px = x + off[0];
            const py = y + off[1];
            const pz = z + off[2];
            target.pos.push(px, py, pz);
            target.norm.push(face.dir[0], face.dir[1], face.dir[2]);

            // AO: look at the two blocks beside this corner beyond the face and the one between
            // them; a corner tucked under a wall is darker than one out in the open.
            let light = 1;
            if (!def.glow) {
              const signA = off[tangentA] * 2 - 1;
              const signB = off[tangentB] * 2 - 1;
              const sa = [0, 0, 0];
              sa[tangentA] = signA;
              const sb = [0, 0, 0];
              sb[tangentB] = signB;
              const side1 = isSolid(
                world.get(nx + sa[0], ny + sa[1], nz + sa[2]),
              );
              const side2 = isSolid(
                world.get(nx + sb[0], ny + sb[1], nz + sb[2]),
              );
              const corner = isSolid(
                world.get(nx + sa[0] + sb[0], ny + sa[1] + sb[1], nz + sa[2] + sb[2]),
              );
              light = AO_LEVELS[vertexAO(side1 ? 1 : 0, side2 ? 1 : 0, corner ? 1 : 0)];
            }
            target.col.push(light, light, light);
            target.uv.push(v === 0 || v === 3 ? u0 : u1, v < 2 ? v0 : v1);
          }
          target.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
          target.count += 4;
        }
      }
    }
  }

  return {
    solid: toGeometry(solid),
    glow: toGeometry(glow),
    coral: toGeometry(coral),
  };
}

function toGeometry(builder) {
  if (builder.count === 0) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(builder.pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(builder.norm, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(builder.uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(builder.col, 3));
  geometry.setIndex(builder.index);
  geometry.computeBoundingSphere();
  return geometry;
}
