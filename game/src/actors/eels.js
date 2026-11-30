// Brine Eels: segmented voxel eels, five boxes each, dark teal with glowing eyes. They swim in the
// water near the pearls from Tide 2 on. A touch costs a heart and shoves you back; coral walls
// stop them the way they stop the sea.
import * as THREE from '../../vendor/three.module.min.js';

const SEGMENTS = 5;

export function createEels(scene, sites) {
  const eels = [];

  for (const site of sites) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x0f3a3a });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7fffd4, toneMapped: false });
    const segments = [];
    for (let i = 0; i < SEGMENTS; i += 1) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.35), bodyMat);
      group.add(mesh);
      segments.push(mesh);
    }
    // Glowing eyes on the head segment.
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat);
    segments[0].add(eyeL, eyeR);
    eyeL.position.set(-0.12, 0.06, 0.14);
    eyeR.position.set(0.12, 0.06, 0.14);

    group.visible = false;
    scene.add(group);

    eels.push({
      group,
      segments,
      site,
      angle: Math.random() * Math.PI * 2,
      radius: 1.6 + Math.random() * 0.6,
      depth: 2.2,
      cooldown: 0,
      center: { x: site.x + 0.5, z: site.z + 0.5 },
    });
  }

  function isBlocked(world, x, y, z) {
    if (!world.inBounds(Math.floor(x), Math.floor(y), Math.floor(z))) return true;
    const id = world.get(Math.floor(x), Math.floor(y), Math.floor(z));
    // Coral and any solid block stop the eel.
    return id !== 0;
  }

  function update(dt, active, player, world, tide, hearts, onHit) {
    let hits = 0;
    for (const eel of eels) {
      eel.group.visible = active;
      if (!active) continue;

      eel.angle += dt * 0.9;
      eel.cooldown = Math.max(0, eel.cooldown - dt);

      // Keep the eel under water: swim around the pearl at a fixed depth below the surface.
      const surface = tide.level;
      const swimY = Math.min(surface - 0.6, eel.center.y ? 0 : 0);
      const targetY = Math.max(0.5, (world.get(eel.center.x | 0, 0, eel.center.z | 0) ? 1 : 1) + eel.depth);
      // Simpler: orbit at a depth a couple of blocks below the pearl site's bed.
      const baseY = 1.5;
      const y = Math.min(surface - 0.5, baseY);

      // Target positions for each segment along the orbit.
      const positions = [];
      for (let i = 0; i < SEGMENTS; i += 1) {
        const a = eel.angle - i * 0.45;
        const r = eel.radius - i * 0.05;
        const x = eel.center.x + Math.cos(a) * r;
        const z = eel.center.z + Math.sin(a) * r;
        positions.push({ x, y, z });
      }

      // Coral blocking: if a segment's cell is solid, hold the previous frame's position.
      for (let i = 0; i < SEGMENTS; i += 1) {
        const p = positions[i];
        if (isBlocked(world, p.x, p.y, p.z)) {
          // skip movement for this segment
          continue;
        }
        eel.segments[i].position.set(p.x - eel.group.position.x, p.y - eel.group.position.y, p.z - eel.group.position.z);
      }
      eel.group.position.set(0, 0, 0);

      // Collision with player.
      const head = eel.segments[0];
      const wx = head.position.x;
      const wy = head.position.y;
      const wz = head.position.z;
      const dx = player.x - wx;
      const dy = player.y + 0.9 - wy;
      const dz = player.z - wz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.1 && eel.cooldown <= 0) {
        eel.cooldown = 1.2;
        hits += 1;
        if (hearts) hearts.damage(1);
        // Push back.
        const len = Math.hypot(dx, dz) || 1;
        player.vx = (dx / len) * 6;
        player.vz = (dz / len) * 6;
        player.vy = 3;
        if (onHit) onHit();
      }
    }
    return hits;
  }

  return { eels, update, group: null };
}