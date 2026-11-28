// The three ways a block can be drawn: ordinary lit stone and sand, unlit pearls that glow in the
// dark, and living coral, whose shader breathes pink and orange over the painted tile.

import * as THREE from '../../vendor/three.module.min.js';
import { RENDER } from '../config.js';

export function createMaterials(atlas) {
  const solid = new THREE.MeshLambertMaterial({ map: atlas.texture, vertexColors: true });

  const glow = new THREE.MeshBasicMaterial({ map: atlas.texture, vertexColors: true, toneMapped: false });

  const coral = new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      uMap: { value: atlas.texture },
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(RENDER.fogColor) },
      uFogNear: { value: RENDER.fogNear },
      uFogFar: { value: RENDER.fogFar },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vTint = color;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec3 vWorld;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // Two overlapping waves, so the reef blooms in patches instead of blinking as one.
        float bloom = 0.5 + 0.5 * sin(uTime * 1.7 + vWorld.x * 2.3 + vWorld.y * 1.4 + vWorld.z * 1.9);
        float swell = 0.5 + 0.5 * sin(uTime * 0.55 + vWorld.y * 0.8 - vWorld.x * 0.4);
        vec3 warm = mix(vec3(1.02, 0.72, 0.78), vec3(1.04, 0.82, 0.6), bloom);
        // Coral keeps a hint of the corner shading but never sinks into shadow: it is alive.
        vec3 col = tex.rgb * mix(vTint, vec3(1.0), 0.5);
        col = mix(col, col * warm, 0.2 + 0.26 * bloom);
        col += warm * (0.04 + 0.08 * bloom) * (0.4 + swell);
        float fog = smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorld));
        gl_FragColor = vec4(mix(col, uFogColor, fog), 1.0);
      }
    `,
  });

  return {
    solid,
    glow,
    coral,
    tick(time) {
      coral.uniforms.uTime.value = time;
    },
  };
}
