// Keyboard and mouse for the person on the island: pointer-lock mouse look, WASD walk, Space
// jump, Shift run, 1-5 to pick a hotbar slot, wheel to cycle, left click to mine, right to build.
// Only events become state here; the game reads and clears it once a frame.

const LOOK_SPEED = 0.0022;
const MAX_PITCH = Math.PI / 2 - 0.02;

export function createControls(canvas, camera, { onLockChange } = {}) {
  const keys = new Set();
  let yaw = 0;
  let pitch = 0;
  let locked = false;
  let breaks = 0;
  let places = 0;
  let slotStep = 0;
  let slotPick = -1;

  function applyLook() {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  applyLook();

  function lock() {
    if (document.pointerLockElement !== canvas) canvas.requestPointerLock();
  }

  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    if (!locked) {
      keys.clear();
      breaks = 0;
      places = 0;
    }
    onLockChange?.(locked);
  });

  document.addEventListener('mousemove', (event) => {
    if (!locked) return;
    yaw -= event.movementX * LOOK_SPEED;
    pitch -= event.movementY * LOOK_SPEED;
    pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    applyLook();
  });

  document.addEventListener('mousedown', (event) => {
    if (!locked) return;
    if (event.button === 0) breaks += 1;
    else if (event.button === 2) places += 1;
  });

  document.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('wheel', (event) => {
    if (!locked) return;
    if (event.deltaY > 0) slotStep += 1;
    else if (event.deltaY < 0) slotStep -= 1;
  }, { passive: true });

  window.addEventListener('keydown', (event) => {
    if (!locked) return;
    keys.add(event.code);
    const digit = Number.parseInt(event.key, 10);
    if (digit >= 1 && digit <= 5) slotPick = digit - 1;
    if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => keys.clear());

  function movement() {
    let forward = 0;
    let strafe = 0;
    if (keys.has('KeyW')) forward += 1;
    if (keys.has('KeyS')) forward -= 1;
    if (keys.has('KeyD')) strafe += 1;
    if (keys.has('KeyA')) strafe -= 1;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    // Forward at yaw 0 looks down -Z.
    let x = -sin * forward + cos * strafe;
    let z = -cos * forward - sin * strafe;
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
  }

  return {
    lock,
    isLocked: () => locked,
    movement,
    jumpHeld: () => keys.has('Space'),
    yaw: () => yaw,
    /** Point the view: used by the title camera and by screenshot staging. */
    setLook(nextYaw, nextPitch) {
      yaw = nextYaw;
      pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, nextPitch));
      applyLook();
    },
    /** Everything that happened since the last frame. */
    take() {
      const action = { breaks, places, slotStep, slotPick, jump: keys.has('Space'), move: movement() };
      breaks = 0;
      places = 0;
      slotStep = 0;
      slotPick = -1;
      return action;
    },
  };
}
