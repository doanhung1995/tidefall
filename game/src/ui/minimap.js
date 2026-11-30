// A small round minimap under the brand: sand and turf for land, blue for sea, pink for coral,
// gold for pearls, red for eels, and an arrow for the diver.
export function createMinimap() {
  const wrap = document.createElement('div');
  wrap.style.position = 'fixed';
  wrap.style.top = '92px';
  wrap.style.left = '26px';
  wrap.style.zIndex = '11';
  wrap.style.width = '96px';
  wrap.style.height = '96px';
  wrap.style.borderRadius = '50%';
  wrap.style.overflow = 'hidden';
  wrap.style.border = '1px solid rgba(160, 232, 220, 0.22)';
  wrap.style.background = '#0a2a30';
  wrap.style.display = 'none';

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  canvas.style.width = '96px';
  canvas.style.height = '96px';
  wrap.appendChild(canvas);
  document.body.appendChild(wrap);

  const ctx = canvas.getContext('2d');

  function update(world, tide, sites, player, eelsObj, yaw) {
    wrap.style.display = 'block';
    const size = world.size;
    const scale = canvas.width / size;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Round clip.
    ctx.save();
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2, 0, Math.PI * 2);
    ctx.clip();

    // Sea background.
    ctx.fillStyle = '#1a5560';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Land / coral.
    for (let z = 0; z < size; z += 1) {
      for (let x = 0; x < size; x += 1) {
        // Find top solid block in this column.
        let top = -1;
        let topId = 0;
        for (let y = world.height - 1; y >= 0; y -= 1) {
          const id = world.get(x, y, z);
          if (id !== 0) { top = y; topId = id; break; }
        }
        const px = x * scale;
        const py = z * scale;
        if (top < 0) continue;
        if (topId === 7) { // CORAL
          ctx.fillStyle = '#ff8ea6';
        } else if (top >= Math.ceil(tide.level)) {
          ctx.fillStyle = top <= 5 ? '#dcc28c' : '#478a6d';
        } else {
          // under water: show as sea (skip, background)
          continue;
        }
        ctx.fillRect(px, py, Math.ceil(scale), Math.ceil(scale));
      }
    }

    // Pearls.
    ctx.fillStyle = '#d8f6ff';
    for (const site of sites) {
      if (world.get(site.x, 1, site.z) === 8) { // PEARL
        const px = (site.x + 0.5) * scale;
        const py = (site.z + 0.5) * scale;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Eels.
    if (eelsObj && eelsObj.eels) {
      ctx.fillStyle = '#ff4d4d';
      for (const eel of eelsObj.eels) {
        if (!eel.group || !eel.group.visible) continue;
        const seg = eel.segments && eel.segments[0];
        if (!seg) continue;
        const wx = seg.position.x + (eel.group.position.x || 0);
        const wz = seg.position.z + (eel.group.position.z || 0);
        // segments positions are relative; fall back to center
        const cx = eel.center.x * scale;
        const cz = eel.center.z * scale;
        ctx.beginPath();
        ctx.arc(cx, cz, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player arrow.
    const ppx = player.x * scale;
    const ppz = player.z * scale;
    ctx.save();
    ctx.translate(ppx, ppz);
    ctx.rotate(-(yaw || 0));
    ctx.fillStyle = '#ffcf7a';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3, 4);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function hide() {
    wrap.style.display = 'none';
  }

  return { canvas, wrap, update, hide };
}