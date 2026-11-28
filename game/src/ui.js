// The DOM face of TIDEFALL: title and pause cards, the tide meter, the hotbar with live
// inventory counts, the underwater tint and short messages. It reads state set by the game and
// never touches blocks or three.js.

import { HOTBAR, WORLD } from './config.js';
import { BLOCKS, blockName } from './world/blocks.js';

export function createUI(atlas, onStart) {
  const overlay = document.getElementById('overlay');
  const hud = document.getElementById('hud');
  const tideValue = document.getElementById('tide-value');
  const tideFill = document.getElementById('tide-fill');
  const tideNote = document.getElementById('tide-note');
  const hotbar = document.getElementById('hotbar');
  const toast = document.getElementById('toast');
  const underwater = document.getElementById('underwater');
  const startButton = document.getElementById('start');
  const overlayTag = document.getElementById('overlay-tag');

  const slots = HOTBAR.map((id, index) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    const img = document.createElement('img');
    img.src = atlas.icon(BLOCKS[id].faces.side);
    img.alt = blockName(id);
    img.draggable = false;
    const key = document.createElement('span');
    key.className = 'key';
    key.textContent = String(index + 1);
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = '0';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = blockName(id);
    slot.append(img, key, count, name);
    hotbar.append(slot);
    return { slot, count };
  });

  startButton.addEventListener('click', () => onStart());

  let toastTimer = 0;

  return {
    showHud() {
      hud.classList.add('on');
    },
    hideHud() {
      hud.classList.remove('on');
    },
    showTitle() {
      overlay.classList.remove('hidden');
      overlay.classList.remove('paused');
      overlayTag.textContent =
        'A quiet island of sand, slate and sunstone. The water will not wait. ' +
        'Dig what you need, build above the line, and see how long your high ground lasts.';
      this.hideHud();
    },
    showPause() {
      overlay.classList.add('paused');
      overlay.classList.remove('hidden');
      overlayTag.textContent = 'The tide keeps its own time. It is waiting for you.';
    },
    hideOverlay() {
      overlay.classList.add('hidden');
      this.showHud();
    },
    setHotbar(inventory, selected) {
      slots.forEach(({ slot, count }, index) => {
        const id = HOTBAR[index];
        const stock = inventory[id] ?? 0;
        count.textContent = String(stock);
        slot.classList.toggle('on', index === selected);
        slot.classList.toggle('empty', stock <= 0);
      });
    },
    setTide(level) {
      const risen = Math.max(0, level - WORLD.seaLevel);
      tideValue.textContent = `+${risen.toFixed(1)} m`;
      const span = WORLD.tideCeiling - WORLD.seaLevel;
      tideFill.style.width = `${Math.min(100, (risen / span) * 100)}%`;
      if (risen >= 6) tideNote.textContent = 'The beach is gone. Whatever you stand on now, you put there.';
      else if (risen >= 2) tideNote.textContent = 'Water is climbing the sand. High ground is running out.';
      else tideNote.textContent = 'Mine, build and climb. Every second the water gains on the sand.';
    },
    setUnderwater(on) {
      underwater.classList.toggle('on', on);
    },
    toast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('on');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('on'), 1500);
    },
  };
}
