// A big, short-lived banner across the middle of the screen for the moments that matter.
// Readable even when the screenshot is small, gone after 1.6 seconds, with a sound.
export function createBanner(audio) {
  let timer = null;
  let node = null;

  function show(text, sound = 'place') {
    if (node) node.remove();
    if (timer) clearTimeout(timer);

    node = document.createElement('div');
    node.textContent = text;
    node.id = 'banner';
    node.style.position = 'fixed';
    node.style.left = '50%';
    node.style.top = '46%';
    node.style.transform = 'translate(-50%, -50%) scale(0.92)';
    node.style.zIndex = '25';
    node.style.padding = '10px 22px';
    node.style.background = 'rgba(8, 30, 36, 0.78)';
    node.style.border = '1px solid rgba(255, 207, 122, 0.45)';
    node.style.borderRadius = '4px';
    node.style.backdropFilter = 'blur(6px)';
    node.style.fontFamily = 'ui-monospace, Menlo, monospace';
    node.style.fontSize = 'clamp(14px, 2.2vw, 22px)';
    node.style.fontWeight = '700';
    node.style.letterSpacing = '0.18em';
    node.style.textTransform = 'uppercase';
    node.style.color = '#ffcf7a';
    node.style.textShadow = '0 2px 12px rgba(0,0,0,0.7)';
    node.style.opacity = '0';
    node.style.transition = 'opacity 160ms ease, transform 160ms ease';
    document.body.appendChild(node);

    requestAnimationFrame(() => {
      node.style.opacity = '1';
      node.style.transform = 'translate(-50%, -50%) scale(1)';
    });

    try { audio?.play(sound); } catch {}

    timer = setTimeout(() => {
      if (!node) return;
      node.style.opacity = '0';
      node.style.transform = 'translate(-50%, -50%) scale(1.04)';
      setTimeout(() => { if (node) { node.remove(); node = null; } }, 200);
    }, 1600);
  }

  function showPersistent(text) {
    if (node) node.remove();
    node = document.createElement('div');
    node.textContent = text;
    node.id = 'banner';
    node.style.position = 'fixed';
    node.style.left = '50%';
    node.style.top = '46%';
    node.style.transform = 'translate(-50%, -50%) scale(1)';
    node.style.zIndex = '25';
    node.style.padding = '10px 22px';
    node.style.background = 'rgba(8, 30, 36, 0.78)';
    node.style.border = '1px solid rgba(255, 207, 122, 0.45)';
    node.style.borderRadius = '4px';
    node.style.backdropFilter = 'blur(6px)';
    node.style.fontFamily = 'ui-monospace, Menlo, monospace';
    node.style.fontSize = 'clamp(14px, 2.2vw, 22px)';
    node.style.fontWeight = '700';
    node.style.letterSpacing = '0.18em';
    node.style.textTransform = 'uppercase';
    node.style.color = '#ffcf7a';
    node.style.textShadow = '0 2px 12px rgba(0,0,0,0.7)';
    node.style.opacity = '1';
    document.body.appendChild(node);
  }
  return { show, showPersistent };
}