// One pooled cloud of point sprites for every burst in the game: spray where sand gives way, a
// pink bloom where a wall turns to coral, a cold flash where a pearl comes up. Nothing is created
// during play; particles are claimed from a fixed ring buffer and recycle themselves.

import * as THREE from '../../vendor/three.module.min.js';

const GRAVITY = 7.5;

export function createParticles(scene, capacity = 900) {
  const position = new Float32Array(capacity * 3);
  const color = new Float32Array(capacity * 3);
  const size = new Float32Array(capacity);
  const fade = new Float32Array(capacity);
  const velocity = new Float32Array(capacity * 3);
  const left = new Float32Array(capacity);
  const span = new Float32Array(capacity);
  const drag = new Float32Array(capacity);
  let cursor = 0;
  let live = 0;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geometry.setAttribute('aFade', new THREE.BufferAttribute(fade, 1));
  geometry.setDrawRange(0, capacity);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {},
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute float aSize;
      attribute float aFade;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vColor = color;
        vFade = aFade;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (300.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5 || vFade <= 0.0) discard;
        float alpha = (1.0 - smoothstep(0.06, 0.5, r)) * vFade;
        gl_FragColor = vec4(vColor * (0.7 + 0.3 * vFade), alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 8;
  scene.add(points);

  const tint = new THREE.Color();

  /** Claim `count` sprites at a world position and send them outward. */
  function emit(x, y, z, options = {}) {
    const {
      count = 10,
      color: hex = 0xffffff,
      speed = 2.2,
      spread = 0.34,
      size: sprite = 0.16,
      life = 0.9,
      up = 1.6,
      gravity = 1,
      wobble = 1,
    } = options;
    tint.set(hex);
    for (let i = 0; i < count; i += 1) {
      const slot = cursor;
      cursor = (cursor + 1) % capacity;
      const p = slot * 3;
      position[p] = x + (Math.random() - 0.5) * spread * 2;
      position[p + 1] = y + (Math.random() - 0.5) * spread * 2;
      position[p + 2] = z + (Math.random() - 0.5) * spread * 2;

      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * speed;
      velocity[p] = Math.cos(angle) * radius;
      velocity[p + 1] = up * (0.4 + Math.random()) * gravity;
      velocity[p + 2] = Math.sin(angle) * radius;

      color[p] = tint.r;
      color[p + 1] = tint.g;
      color[p + 2] = tint.b;
      size[slot] = sprite * (0.6 + Math.random() * 0.8);
      left[slot] = life * (0.7 + Math.random() * 0.6);
      span[slot] = left[slot];
      fade[slot] = 1;
      drag[slot] = wobble;
    }
    live = 1;
    geometry.attributes.color.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aFade.needsUpdate = true;
  }

  function update(dt) {
    if (live === 0) return;
    let alive = 0;
    for (let slot = 0; slot < capacity; slot += 1) {
      if (left[slot] <= 0) {
        if (fade[slot] !== 0) fade[slot] = 0;
        continue;
      }
      const p = slot * 3;
      left[slot] -= dt;
      const t = Math.max(0, left[slot]) / span[slot];
      const slow = 1 - Math.min(0.9, dt * (1.4 + drag[slot] * 1.6));
      velocity[p] *= slow;
      velocity[p + 1] = velocity[p + 1] * slow - GRAVITY * dt * 0.45;
      velocity[p + 2] *= slow;
      position[p] += velocity[p] * dt;
      position[p + 1] += velocity[p + 1] * dt;
      position[p + 2] += velocity[p + 2] * dt;
      fade[slot] = t * t;
      if (left[slot] <= 0) fade[slot] = 0;
      alive += 1;
    }
    if (alive === 0) live = 0;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aFade.needsUpdate = true;
  }

  return { emit, update, points };
}
