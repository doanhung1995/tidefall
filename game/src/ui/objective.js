// A top-centre objective panel: which tide you are on, what you are trying to do, and how many of
// this tide's pearls you have raised.
export function createObjective() {
  const panel = document.createElement('div');
  panel.style.position = 'fixed';
  panel.style.top = '18px';
  panel.style.left = '50%';
  panel.style.transform = 'translateX(-50%)';
  panel.style.zIndex = '11';
  panel.style.width = 'min(320px, 46vw)';
  panel.style.padding = '8px 12px 9px';
  panel.style.background = 'rgba(7, 35, 41, 0.62)';
  panel.style.border = '1px solid rgba(160, 232, 220, 0.22)';
  panel.style.borderRadius = '6px';
  panel.style.backdropFilter = 'blur(8px)';
  panel.style.fontFamily = 'ui-monospace, Menlo, monospace';
  panel.style.pointerEvents = 'none';
  panel.style.display = 'none';

  const name = document.createElement('div');
  name.style.fontSize = '11px';
  name.style.letterSpacing = '0.18em';
  name.style.textTransform = 'uppercase';
  name.style.color = '#a7e8d8';

  const goal = document.createElement('div');
  goal.style.fontSize = '10px';
  goal.style.letterSpacing = '0.06em';
  goal.style.color = 'rgba(238,247,244,0.72)';
  goal.style.marginTop = '4px';
  goal.style.lineHeight = '1.4';

  const track = document.createElement('div');
  track.style.marginTop = '7px';
  track.style.height = '4px';
  track.style.background = 'rgba(167,232,216,0.14)';
  track.style.borderRadius = '2px';
  track.style.overflow = 'hidden';

  const fill = document.createElement('div');
  fill.style.height = '100%';
  fill.style.width = '0%';
  fill.style.background = 'linear-gradient(90deg, #3fa797, #ffcf7a)';
  track.appendChild(fill);

  panel.append(name, goal, track);
  document.body.appendChild(panel);

  function set(levelName, goalText, pearlsThisTide, pearlsPerTide) {
    panel.style.display = 'block';
    name.textContent = levelName;
    goal.textContent = goalText;
    const pct = Math.min(100, (pearlsThisTide / Math.max(1, pearlsPerTide)) * 100);
    fill.style.width = pct + '%';
  }

  function hide() {
    panel.style.display = 'none';
  }

  return { set, hide, panel };
}