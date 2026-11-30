// Everything three.js owns: the renderer and camera, a gradient sky, a warm sun, hemi fill and
// the sea itself, a grid of transparent water that swells and drifts while the tide climbs. The
// sea reads a wetness mask each frame, so it is drawn only where the water has actually reached:
// a sealed coral pocket has no water surface hovering inside it.

import * as THREE from '../../vendor/three.module.min.js';
import { RENDER } from '../config.js';

export function createScene(canvas, seaSize) {
  const waterMask = createWaterMask(seaSize);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(RENDER.fogColor, RENDER.fogNear, RENDER.fogFar);

  const camera = new THREE.PerspectiveCamera(RENDER.fov, window.innerWidth / window.innerHeight, 0.1, 420);
  camera.rotation.order = 'YXZ';

  const [sx, sy, sz] = RENDER.sunDir;
  const sun = new THREE.DirectionalLight(0xffd2a6, 3.3);
  sun.position.set(sx * 120, sy * 120, sz * 120);
  scene.add(sun);

  // Sky warmth from above, lagoon bounce from below: soft enough that no face goes black.
  const hemi = new THREE.HemisphereLight(0xffd0ae, 0x557a72, 1.85);
  scene.add(hemi);
  const fill = new THREE.AmbientLight(0x9a8ea6, 0.45);
  scene.add(fill);

  const sky = createSky();
  scene.add(sky);
  scene.userData.sky = sky;
  const water = createWater(seaSize, waterMask);
  scene.add(water.mesh);
  scene.userData.water = water.mesh;
  scene.add(createSeaFloor(seaSize));

  // The sea should close in around your head. Fog turns teal and short, and the surface above
  // goes with it, so a dive reads as a dive and not as a bright desert with a roof.
  const airFog = new THREE.Color(RENDER.fogColor);
  let airNear = RENDER.fogNear;
  let airFar = RENDER.fogFar;
  const murkFog = new THREE.Color(0x1d6f86);
  let murk = 0;

  /** Night dives go almost black; the day lagoon stays a bright teal. */
  function setMurk(colorHex) {
    murkFog.setHex(colorHex);
  }

  /** Each tide brings its own haze; keep the air fog so a dive can still dissolve into murk. */
  function setAirFog(colorHex, near, far) {
    airFog.setHex(colorHex);
    if (near != null) airNear = near;
    if (far != null) airFar = far;
  }

  function setUnderwater(on, dt) {
    murk += ((on ? 1 : 0) - murk) * Math.min(1, dt * 5);
    scene.fog.color.copy(airFog).lerp(murkFog, murk);
    scene.fog.near = airNear + (1.2 - airNear) * murk;
    scene.fog.far = airFar + (30 - airFar) * murk;
    const uniforms = water.material.uniforms;
    uniforms.uFogColor.value.copy(airFog).lerp(murkFog, murk);
    uniforms.uFogNear.value = airNear + (1.2 - airNear) * murk;
    uniforms.uFogFar.value = airFar + 40 + (30 - airFar - 40) * murk;
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  return { renderer, scene, camera, water, sun, hemi, sky, waterMask, setUnderwater, setAirFog, setMurk };
}

/** One byte per column: 1 where the sea surface is open, 0 where a wall or a roof keeps it out. */
function createWaterMask(seaSize) {
  const data = new Uint8Array(seaSize * seaSize * 4);
  const texture = new THREE.DataTexture(data, seaSize, seaSize, THREE.RGBAFormat);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.flipY = false;
  texture.needsUpdate = true;
  return {
    texture,
    size: seaSize,
    upload(mask) {
      for (let i = 0; i < mask.length; i += 1) data[i * 4] = mask[i] ? 255 : 0;
      texture.needsUpdate = true;
    },
  };
}

function createSky() {
  const geometry = new THREE.SphereGeometry(330, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(RENDER.skyTop) },
      uHorizon: { value: new THREE.Color(RENDER.skyHorizon) },
      uGlow: { value: new THREE.Color(RENDER.skyGlow) },
      uSun: { value: new THREE.Color(RENDER.sunColor) },
      uSunDir: { value: new THREE.Vector3(...RENDER.sunDir).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uSun;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);
        // Indigo overhead, apricot at the waterline, and a broad warm band just above it.
        vec3 col = mix(uHorizon, uTop, pow(h, 0.62));
        col = mix(col, uGlow, pow(1.0 - h, 3.4) * 0.55);
        // The sun sits low over the sea: a small hard disc inside a wide soft flare.
        float d = max(dot(dir, uSunDir), 0.0);
        col = mix(col, uSun, pow(d, 9.0) * 0.26 + pow(d, 420.0) * 0.95);
        // A faint rose seam along the horizon, where the last light lands on the haze.
        float seam = exp(-abs(dir.y) * 24.0);
        col += vec3(0.2, 0.07, 0.04) * seam * (0.4 + 0.6 * pow(max(dot(dir, uSunDir), 0.0), 2.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

function createSeaFloor(seaSize) {
  // A dark plate just under the island's own seabed: it hides the world's square edge beneath
  // the water and gives the open sea some depth.
  const span = seaSize + 4000;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(span, span),
    new THREE.MeshBasicMaterial({ color: 0x1a5560, fog: true }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(seaSize / 2, 0.4, seaSize / 2);
  floor.renderOrder = 1;
  return floor;
}

function createWater(seaSize, mask) {
  const span = seaSize + 4000;
  const geometry = new THREE.PlaneGeometry(span, span, 72, 72);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x115a6e) },
      uShallow: { value: new THREE.Color(0x58bfae) },
      uSunDir: { value: new THREE.Vector3(...RENDER.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(0xffd9a8) },
      uSky: { value: new THREE.Color(RENDER.skyHorizon) },
      uFogColor: { value: new THREE.Color(RENDER.fogColor) },
      uFogNear: { value: RENDER.fogNear },
      uFogFar: { value: RENDER.fogFar + 40 },
      uMask: { value: mask.texture },
      uMapSize: { value: seaSize },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld;
      varying float vWave;
      void main() {
        vec3 p = position;
        float wave = sin(p.x * 0.42 + uTime * 1.3) * 0.07
                   + sin(p.y * 0.31 - uTime * 1.05) * 0.05
                   + sin((p.x + p.y) * 0.19 + uTime * 0.6) * 0.04;
        p.z += wave;
        vWave = wave;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSky;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform sampler2D uMask;
      uniform float uMapSize;
      varying vec3 vWorld;
      varying float vWave;
      void main() {
        // Outside the island's square the open sea runs to the horizon; inside it, only the
        // columns the tide has flooded show a surface.
        float wet = 1.0;
        float shore = 0.0;
        if (vWorld.x >= 0.0 && vWorld.z >= 0.0 && vWorld.x < uMapSize && vWorld.z < uMapSize) {
          vec2 uv = vec2(vWorld.x / uMapSize, vWorld.z / uMapSize);
          wet = texture2D(uMask, uv).r;
          // Foam wherever a neighbour column is dry: it traces the coast, and every coral dam.
          vec2 texel = vec2(1.0 / uMapSize, 0.0);
          float east = 1.0 - texture2D(uMask, uv + texel).r;
          float west = 1.0 - texture2D(uMask, uv - texel).r;
          vec2 texelZ = vec2(0.0, 1.0 / uMapSize);
          float south = 1.0 - texture2D(uMask, uv + texelZ).r;
          float north = 1.0 - texture2D(uMask, uv - texelZ).r;
          shore = max(max(east, west), max(south, north));
          shore *= step(0.02, uv.x) * step(uv.x, 0.98) * step(0.02, uv.y) * step(uv.y, 0.98);
        }
        if (wet < 0.5) discard;
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float distance = length(cameraPosition - vWorld);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.0);
        vec3 col = mix(uDeep, uShallow, 0.35 + vWave * 2.2);
        // The sun's road: a long warm shimmer running from the waterline toward the viewer.
        vec3 bounce = reflect(-viewDir, vec3(0.0, 1.0, 0.0));
        float toward = max(dot(bounce, uSunDir), 0.0);
        float chopFade = 1.0 - smoothstep(9.0, 42.0, distance);
        float chop = 0.8 + 0.2 * sin(vWorld.x * 1.9 + uTime * 1.7) * sin(vWorld.z * 1.4 - uTime * 1.3) * chopFade;
        col += uSunColor * (pow(toward, 110.0) * 1.25 + pow(toward, 9.0) * 0.2) * chop;
        col = mix(col, uSky, fresnel * 0.18);
        float alpha = mix(0.9, 0.97, fresnel);
        float fog = smoothstep(uFogNear, uFogFar, distance);
        // Foam sits on top of the fog: a coast should stay a coast all the way to the haze.
        col = mix(col, vec3(0.94, 0.99, 0.97), shore * 0.34 * (1.0 - fog * 0.5));
        col = mix(col, uFogColor, fog * 0.35);
        alpha = mix(alpha, 1.0, fog);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(seaSize / 2, 3, seaSize / 2);
  mesh.renderOrder = 5;
  return { mesh, material };
}
