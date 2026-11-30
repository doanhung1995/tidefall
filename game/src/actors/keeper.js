// Old Marrow, the lighthouse keeper. A small voxel figure — body, head, lantern — planted on the
// highest point of the island. He watches the sea and says one short line at the moments that matter.
import * as THREE from '../../vendor/three.module.min.js';

const LINES = {
  levelStart: [
    'Build where the water is. It can\u2019t take coral back.',
    'The sea keeps its own time. Yours is shorter.',
    'Sand is a promise the water always breaks.',
  ],
  firstCoral: [
    'There. That wall is yours now. Coral keeps.',
    'Good. Anything in the water belongs to the reef now.',
    'A dam, not a tower. You\u2019re learning.',
  ],
  firstPearl: [
    'First pearl up. The sea felt that.',
    'One voice in the bell. Keep diving.',
    'The tide blinked. Don\u2019t waste it.',
  ],
  seaClose: [
    'The water is at your heels. Climb, or wall it out.',
    'One block of air left. Make it count.',
    'The sea is close enough to touch. Don\u2019t let it.',
  ],
  lastPearl: [
    'The bell rings! The tide lets go.',
    'Six pearls, one bell. The island breathes again.',
    'You walled out the sea and took its treasure. Well done, diver.',
  ],
};

export function createKeeper(scene, position) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xd9c4a0 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffcf7a, toneMapped: false });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.32), bodyMat);
  body.position.set(0, 0.375, 0);
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), headMat);
  head.position.set(0, 0.92, 0);
  group.add(head);

  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), lanternMat);
  lantern.position.set(0.32, 0.55, 0);
  group.add(lantern);

  // A small lighthouse under his feet.
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x6b7480 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), stoneMat);
  base.position.set(0, -0.2, 0);
  group.add(base);

  group.position.set(position.x, position.y, position.z);
  scene.add(group);

  // Speech panel in the DOM.
  const panel = document.createElement('div');
  panel.id = 'keeper-speech';
  panel.style.position = 'fixed';
  panel.style.left = '50%';
  panel.style.bottom = '150px';
  panel.style.transform = 'translateX(-50%)';
  panel.style.maxWidth = '420px';
  panel.style.padding = '8px 14px';
  panel.style.background = 'rgba(8, 30, 36, 0.72)';
  panel.style.border = '1px solid rgba(160, 232, 220, 0.22)';
  panel.style.borderRadius = '6px';
  panel.style.backdropFilter = 'blur(6px)';
  panel.style.fontFamily = 'ui-monospace, Menlo, monospace';
  panel.style.fontSize = '11px';
  panel.style.letterSpacing = '0.08em';
  panel.style.color = '#eef7f4';
  panel.style.opacity = '0';
  panel.style.transition = 'opacity 220ms ease';
  panel.style.pointerEvents = 'none';
  panel.style.zIndex = '12';
  document.body.appendChild(panel);

  let hideTimer = null;

  function speak(key) {
    const pool = LINES[key];
    if (!pool || pool.length === 0) return;
    const line = pool[Math.floor(Math.random() * pool.length)];
    panel.textContent = 'Old Marrow: \u201c' + line + '\u201d';
    panel.style.opacity = '1';
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      panel.style.opacity = '0';
    }, 4200);
  }

  function update(dt, time) {
    // Lantern flicker.
    lantern.material.color.setHex(Math.random() > 0.92 ? 0xfff0cd : 0xffcf7a);
    group.position.y = position.y + Math.sin((time || 0) * 1.4) * 0.02;
  }

  function speakPersistent(key) {
    const pool = LINES[key];
    if (!pool || pool.length === 0) return;
    const line = pool[0];
    panel.textContent = 'Old Marrow: \u201c' + line + '\u201d';
    panel.style.opacity = '1';
  }
  function hide() {
    panel.style.opacity = '0';
  }

  return { group, speak, speakPersistent, hide, update };
}