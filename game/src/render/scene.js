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

  const sun = new THREE.DirectionalLight(0xfff2d8, 3.0);
  sun.position.set(62, 84, 44);
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xd6efea, 0x66795f, 1.7);
  scene.add(hemi);

  const sky = createSky();
  scene.add(sky);
  scene.userData.sky = sky;
  const water = createWater(seaSize, waterMask);
  scene.add(water.mesh);
  scene.userData.water = water.mesh;
  scene.add(createSeaFloor(seaSize));

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  return { renderer, scene, camera, water, sun, sky, waterMask };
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
      uSun: { value: new THREE.Color(0xfff3cf) },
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
      uniform vec3 uSun;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.72));
        float disc = pow(max(dot(normalize(vDir), normalize(vec3(-0.55, 0.6, -0.42))), 0.0), 220.0);
        float haze = pow(max(dot(normalize(vDir), normalize(vec3(-0.55, 0.6, -0.42))), 0.0), 12.0);
        col = mix(col, uSun, haze * 0.22 + disc * 0.9);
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
  const span = seaSize + 1200;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(span, span),
    new THREE.MeshBasicMaterial({ color: 0x14484e }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(seaSize / 2, 0.4, seaSize / 2);
  floor.renderOrder = 1;
  return floor;
}

function createWater(seaSize, mask) {
  const span = seaSize + 1200;
  const geometry = new THREE.PlaneGeometry(span, span, 72, 72);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x1b6a76) },
      uShallow: { value: new THREE.Color(0x63bdae) },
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
        if (vWorld.x >= 0.0 && vWorld.z >= 0.0 && vWorld.x < uMapSize && vWorld.z < uMapSize) {
          wet = texture2D(uMask, vec2(vWorld.x / uMapSize, vWorld.z / uMapSize)).r;
        }
        if (wet < 0.5) discard;
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float distance = length(cameraPosition - vWorld);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.0);
        vec3 col = mix(uDeep, uShallow, 0.35 + vWave * 2.2);
        // A slow glint grid, only close by, so the far water does not alias into rain.
        float near = 1.0 - smoothstep(24.0, 80.0, distance);
        float glint = sin(vWorld.x * 5.3 + uTime * 1.5) * sin(vWorld.z * 4.6 - uTime * 1.15);
        col += vec3(0.4, 0.6, 0.56) * smoothstep(0.86, 1.0, glint) * near * (1.0 - fresnel);
        col = mix(col, uSky, fresnel * 0.55);
        float alpha = mix(0.45, 0.8, fresnel);
        float fog = smoothstep(uFogNear, uFogFar, distance);
        col = mix(col, uFogColor, fog * 0.92);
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
