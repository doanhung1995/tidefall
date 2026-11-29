// Six pale columns of light over the pearl sites, so the treasure can be spotted from the beach and
// followed down. They are pure light: no depth write, additive, gone the moment a pearl is lifted.

import * as THREE from '../../vendor/three.module.min.js';

function gradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createLinearGradient(0, 64, 0, 0);
  shade.addColorStop(0, 'rgba(180, 245, 255, 0)');
  shade.addColorStop(0.25, 'rgba(190, 248, 255, 0.55)');
  shade.addColorStop(0.7, 'rgba(150, 235, 255, 0.22)');
  shade.addColorStop(1, 'rgba(140, 230, 255, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 4, 64);
  // A brighter core down the middle.
  const core = ctx.createLinearGradient(1, 64, 1, 0);
  core.addColorStop(0, 'rgba(255, 255, 255, 0)');
  core.addColorStop(0.3, 'rgba(255, 255, 255, 0.5)');
  core.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(1, 0, 2, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPearlBeacons(scene, sites) {
  const texture = gradientTexture();
  const geometry = new THREE.PlaneGeometry(1.5, 13);
  const group = new THREE.Group();
  const beams = [];

  for (const site of sites) {
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      color: 0x9fe4ff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const beam = new THREE.Group();
    const a = new THREE.Mesh(geometry, material);
    const b = new THREE.Mesh(geometry, material);
    b.rotation.y = Math.PI / 2;
    beam.add(a, b);
    beam.position.set(site.x + 0.5, 11.4, site.z + 0.5);
    group.add(beam);
    beams.push({ beam, material, x: site.x, z: site.z });
  }

  scene.add(group);

  return {
    tick(time) {
      const pulse = 0.12 + Math.sin(time * 1.6) * 0.04;
      for (const entry of beams) {
        entry.material.opacity = entry.beam.visible ? pulse : 0;
        entry.beam.position.y = 11.4 + Math.sin(time * 0.9 + entry.x) * 0.35;
      }
    },
    hide(x, z) {
      for (const entry of beams) {
        if (entry.x === x && entry.z === z) entry.beam.visible = false;
      }
    },
  };
}
