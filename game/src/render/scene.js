// Everything three.js owns: the renderer and camera, a gradient sky, a warm sun, hemi fill and
// the sea itself, a grid of transparent water that swells and drifts while the tide climbs.

import * as THREE from '../../vendor/three.module.min.js';
import { RENDER } from '../config.js';

export function createScene(canvas, seaSize) {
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
  const water = createWater(seaSize);
  scene.add(water.mesh);
  scene.userData.water = water.mesh;
  scene.add(createSeaFloor(seaSize));

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  return { renderer, scene, camera, water, sun, sky };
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
  floor.position.set(seaSize / 2, 9.4, seaSize / 2);
  floor.renderOrder = 1;
  return floor;
}

function createWater(seaSize) {
  const span = seaSize + 1200;
  const geometry = new THREE.PlaneGeometry(span, span, 72, 72);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x0d4a55) },
      uShallow: { value: new THREE.Color(0x3f9a90) },
      uSky: { value: new THREE.Color(RENDER.skyHorizon) },
      uFogColor: { value: new THREE.Color(RENDER.fogColor) },
      uFogNear: { value: RENDER.fogNear },
      uFogFar: { value: RENDER.fogFar + 40 },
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
      varying vec3 vWorld;
      varying float vWave;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.2);
        vec3 col = mix(uDeep, uShallow, 0.4 + vWave * 2.0);
        col = mix(col, uSky, fresnel * 0.5);
        float alpha = 0.72 + fresnel * 0.2;
        float distance = length(cameraPosition - vWorld);
        float fog = smoothstep(uFogNear, uFogFar, distance);
        col = mix(col, uFogColor, fog * 0.92);
        alpha = mix(alpha, 1.0, fog);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(seaSize / 2, 14, seaSize / 2);
  mesh.renderOrder = 5;
  return { mesh, material };
}
