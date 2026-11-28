// The TIDEFALL wordmark, drawn into a canvas instead of set in type: a warm gradient across the
// letters, a dark cut line under each so it survives a pale sky, a slow swell so the name breathes
// with the sea, and a tide line drawn underneath it.

const WORD = 'TIDEFALL';

export function createLogo(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let size = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    width = rect.width;
    height = rect.height;
    size = Math.min(width / 5.4, height * 0.72);
  }

  function draw(time) {
    if (!width) resize();
    if (!width) return;
    ctx.clearRect(0, 0, width, height);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `700 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;

    const gap = size * 0.075;
    const widths = [...WORD].map((letter) => ctx.measureText(letter).width);
    const total = widths.reduce((sum, w) => sum + w, 0) + gap * (WORD.length - 1);
    let x = (width - total) / 2;

    const pour = ctx.createLinearGradient(0, height * 0.12, 0, height * 0.92);
    pour.addColorStop(0, '#fff4dc');
    pour.addColorStop(0.42, '#ffd182');
    pour.addColorStop(0.78, '#ff9f6d');
    pour.addColorStop(1, '#c9605f');

    [...WORD].forEach((letter, i) => {
      const bob = Math.sin(time * 1.15 + i * 0.52) * size * 0.028;
      const y = height * 0.5 + bob;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2, size * 0.05);
      ctx.strokeStyle = 'rgba(18, 10, 18, 0.72)';
      ctx.shadowColor = 'rgba(255, 138, 86, 0.5)';
      ctx.shadowBlur = size * 0.4;
      ctx.strokeText(letter, x, y);
      ctx.shadowBlur = 0;
      ctx.fillStyle = pour;
      ctx.fillText(letter, x, y);
      ctx.restore();
      x += widths[i] + gap;
    });

    // The tide line: a shallow sine drawn under the name, thickening where the light lands.
    ctx.beginPath();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 207, 122, 0.34)';
    for (let px = 0; px <= width; px += 3) {
      const py = height * 0.9 + Math.sin(px * 0.032 + time * 1.5) * 2.4;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  window.addEventListener('resize', resize);
  resize();
  return { draw, resize };
}
