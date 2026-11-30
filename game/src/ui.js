// The DOM face of TIDEFALL: title and pause cards, the tide panel with its countdown, the pearl
// pips, the breath bar, the score, the underwater tint and the two ending cards. It reads state
// set by the game and never touches blocks or three.js.

import { HOTBAR, RULES, WORLD } from './config.js';
import { loadBest } from './best.js';
import { createLogo } from './logo.js';
import { BLOCKS, blockName } from './world/blocks.js';

const two = (n) => String(n).padStart(2, '0');

export function createUI(atlas, { onStart, onRestart }) {
  const overlay = document.getElementById('overlay');
  const hud = document.getElementById('hud');
  const startCard = document.getElementById('start-card');
  const resultCard = document.getElementById('result-card');
  const startButton = document.getElementById('start');
  const againButton = document.getElementById('again');
  const tideValue = document.getElementById('tide-value');
  const tideFill = document.getElementById('tide-fill');
  const tideNote = document.getElementById('tide-note');
  const riseValue = document.getElementById('rise-value');
  const pearlValue = document.getElementById('pearl-value');
  const pearlPips = document.getElementById('pearl-pips');
  const scoreValue = document.getElementById('score-value');
  const scoreNote = document.getElementById('score-note');
  const hotbar = document.getElementById('hotbar');
  const toast = document.getElementById('toast');
  const underwater = document.getElementById('underwater');
  const breathPanel = document.getElementById('breath-panel');
  const breathFill = document.getElementById('breath-fill');
  const breathLabel = document.getElementById('breath-label');
  const danger = document.getElementById('danger');
  const flash = document.getElementById('flash');
  const bestValue = document.getElementById('best-value');
  const logo = createLogo(document.getElementById('logo'));
  let best = loadBest();

  const pips = [];
  for (let i = 0; i < WORLD.pearls; i += 1) {
    const pip = document.createElement('i');
    pearlPips.append(pip);
    pips.push(pip);
  }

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
  againButton.addEventListener('click', () => onRestart());

  const eyebrow = document.querySelector('#start-card .eyebrow');
  const tagline = document.getElementById('overlay-tag');
  const titleEyebrow = eyebrow.textContent;
  const titleTagline = tagline.textContent;

  let toastTimer = 0;
  let lastCountdown = '';

  return {
    showHud() {
      hud.classList.add('on');
    },
    hideHud() {
      hud.classList.remove('on');
    },
    showTitle() {
      eyebrow.textContent = titleEyebrow;
      tagline.textContent = titleTagline;
      overlay.classList.remove('hidden', 'paused', 'ended');
      startCard.hidden = false;
      resultCard.hidden = true;
      this.setBest(best);
      this.hideHud();
    },
    /** The wordmark breathes while the card is up; called once a frame by the loop. */
    drawLogo(time) {
      if (startCard.hidden || overlay.classList.contains('hidden')) return;
      logo.draw(time);
    },
    setBest(value) {
      best = Math.max(best, value);
      bestValue.textContent = String(best);
    },
    showPause() {
      eyebrow.textContent = 'Paused';
      tagline.textContent = 'The sea holds its breath while you are away. Nothing is rising, and nothing is lost.';
      overlay.classList.add('paused');
      overlay.classList.remove('hidden');
      startCard.hidden = false;
      resultCard.hidden = true;
    },
    hideOverlay() {
      overlay.classList.add('hidden');
      overlay.classList.remove('paused');
      this.showHud();
    },
    showResult({ won, score, best, fresh, seconds, pearls, pearlPoints, coral, damPoints, damBlocks, tide = 1, tideName = '', tideCount = 3 }) {
      overlay.classList.remove('hidden', 'paused');
      overlay.classList.add('ended');
      startCard.hidden = true;
      resultCard.hidden = false;
      document.getElementById('result-eyebrow').textContent = won
        ? 'Six pearls, one bell'
        : 'Out of air';
      document.getElementById('result-title').textContent = won
        ? 'The Tide Bell rings'
        : 'Swallowed by the tide';
      document.getElementById('result-tag').textContent = won
        ? 'The last pearl comes up and the tide bell rings through the water. The sea lets go of the island.'
        : 'Your air ran out under the line. A sealed coral pocket would have kept you dry down there.';
      document.getElementById('result-meta').textContent =
        `Tide ${tide} of ${tideCount}${tideName ? ` · ${tideName}` : ''} · ${pearls} pearl${pearls === 1 ? '' : 's'} raised`;
      // The four point lines sum exactly to the final score; the tide line above carries no points.
      document.getElementById('result-lines').innerHTML = [
        [`Pearls · ${pearls} × ${RULES.pearlScore} × ${tide}`, String(pearlPoints ?? pearls * RULES.pearlScore)],
        [`Dry blocks · ${damBlocks ?? 0} × 10 × ${tide}`, String(damPoints ?? 0)],
        [`Coral grown · ${coral} × ${RULES.coralScore}`, String(coral * RULES.coralScore)],
        ['Seconds survived', String(seconds)],
      ]
        .map(([label, value]) => `<div class="result-line"><span>${label}</span><b>${value}</b></div>`)
        .join('');
      document.getElementById('result-score').textContent = String(score);
      document.getElementById('result-best').textContent = String(best);
      document.getElementById('result-fresh').hidden = !fresh;
      this.hideHud();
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
    setTide(tide) {
      const level = tide.level;
      tideValue.textContent = `${level.toFixed(1)} m`;
      const span = 20;
      tideFill.style.width = `${Math.min(100, (Math.max(0, level - WORLD.seaStart) / span) * 100)}%`;

      const total = Math.ceil(tide.nextIn);
      const clock = `${two(Math.floor(total / 60))}:${two(total % 60)}`;
      if (clock !== lastCountdown) {
        lastCountdown = clock;
        riseValue.textContent = clock;
      }

      if (level < 4) tideNote.textContent = 'The lagoon is ankle deep. The pearls are one breath down.';
      else if (level < 8) tideNote.textContent = 'Water is eating the sand. Anything you put in it becomes coral.';
      else if (level < 14) tideNote.textContent = 'The beach is gone. Dam a pocket, or stay on the hills.';
      else tideNote.textContent = 'Only the hills and whatever you walled off are left.';
    },
    setPearls(count) {
      pearlValue.textContent = `${count} / ${WORLD.pearls}`;
      pips.forEach((pip, index) => pip.classList.toggle('on', index < count));
    },
    setScore(score, multiplier = 1) {
      scoreValue.textContent = String(score.total);
      scoreNote.textContent = `${score.seconds}s \u00b7 ${score.pearls} pearls \u00b7 ${score.coral} coral \u00b7 \u00d7${multiplier}`;
    },
    setBreath(pct, wet, over) {
      const clamped = Math.max(0, Math.min(1, pct));
      breathFill.style.width = `${clamped * 100}%`;
      const low = clamped < 0.3;
      breathPanel.classList.toggle('low', low && !over);
      breathPanel.classList.toggle('calm', clamped > 0.995 && !wet);
      breathLabel.textContent = wet ? 'Air' : 'Air';
      danger.style.opacity = clamped < 0.3 && !over ? `${(1 - clamped / 0.3) * 0.85}` : '0';
    },
    setUnderwater(on) {
      underwater.classList.toggle('on', on);
    },
    /** A cold white pulse across the screen when a pearl comes up. */
    flash() {
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
    },
    toast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('on');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('on'), 2600);
    },
  };
}
