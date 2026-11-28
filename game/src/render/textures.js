// TIDEFALL's block art, painted from scratch on a canvas while the page loads. One 16x16 tile
// per face type, arranged in a 64x64 atlas: warm sand, teal tide grass, slate, driftwood,
// salt leaves, living coral and a tide pearl. Nothing is loaded from disk or the network.

import * as THREE from '../../vendor/three.module.min.js';

export const TILE = 16;
const COLUMNS = 4;
const ROWS = 4;
const ATLAS = TILE * COLUMNS;

const PALETTE = {
  sand: ['#dcc28c', '#ecd6a6', '#c6ab79', '#b09668'],
  grassTop: ['#478a6d', '#57a582', '#38765d', '#63b491'],
  grassSide: ['#478a6d', '#57a582', '#38765d'],
  dirt: ['#6b5140', '#7d604a', '#57402f', '#86694f'],
  stone: ['#6b7480', '#7d8792', '#575f6a', '#8f99a4'],
  logSide: ['#7a5a3e', '#8c6b4b', '#63462f', '#96745a'],
  logTop: ['#a37b53', '#8a6543', '#b98f63', '#755633'],
  leaves: ['#356f5b', '#47906f', '#22503f', '#58a483'],
  coral: ['#e08b98', '#f4b3bb', '#bf6c7c', '#eda77c'],
  pearl: ['#cfe8f2', '#ffffff', '#8fb8cc', '#a9e6ff'],
};

export const TILE_INDEX = {
  sand: 0,
  grass_top: 1,
  grass_side: 2,
  dirt: 3,
  stone: 4,
  log_side: 5,
  log_top: 6,
  leaves: 7,
  coral: 8,
  pearl: 9,
};

/** A tiny deterministic random so the speckle pattern is identical on every load. */
function speckle(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function paintTile(ctx, index, painter) {
  const col = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const ox = col * TILE;
  const oy = row * TILE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, TILE, TILE);
  ctx.clip();
  painter(ox, oy);
  ctx.restore();
}

function dot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
}

function field(ctx, ox, oy, rng, [base, light, dark, accent], count = 54) {
  ctx.fillStyle = base;
  ctx.fillRect(ox, oy, TILE, TILE);
  for (let i = 0; i < count; i += 1) {
    const x = ox + Math.floor(rng() * TILE);
    const y = oy + Math.floor(rng() * TILE);
    dot(ctx, x, y, rng() < 0.55 ? light : rng() < 0.5 ? dark : accent ?? dark);
  }
}

function paintSand(ctx, ox, oy, rng) {
  field(ctx, ox, oy, rng, PALETTE.sand, 70);
  for (let i = 0; i < 5; i += 1) {
    const x = ox + Math.floor(rng() * 12);
    const y = oy + Math.floor(rng() * 14);
    ctx.fillStyle = rng() < 0.5 ? '#e6d09f' : '#bda071';
    ctx.fillRect(x, y, 2 + Math.floor(rng() * 2), 1);
  }
}

function paintGrassTop(ctx, ox, oy, rng) {
  field(ctx, ox, oy, rng, PALETTE.grassTop, 80);
  for (let i = 0; i < 12; i += 1) {
    const x = ox + Math.floor(rng() * TILE);
    const y = oy + Math.floor(rng() * TILE);
    dot(ctx, x, y, rng() < 0.5 ? PALETTE.grassTop[0] : PALETTE.grassTop[3]);
    if (rng() < 0.35) dot(ctx, x, y + 1, PALETTE.grassTop[2]);
  }
}

function paintGrassSide(ctx, ox, oy, rng) {
  field(ctx, ox, oy, rng, PALETTE.dirt, 46);
  const [base, light, dark] = PALETTE.grassSide;
  // A ragged turf edge: a dark lip on top, a mottled green band, blades falling into the earth.
  for (let x = 0; x < TILE; x += 1) {
    const depth = 3 + Math.floor(rng() * 3);
    for (let y = 0; y < depth; y += 1) {
      const shade = y === 0 ? dark : rng() < 0.28 ? light : rng() < 0.14 ? dark : base;
      dot(ctx, ox + x, oy + y, shade);
    }
    if (rng() < 0.55) dot(ctx, ox + x, oy + depth, rng() < 0.5 ? dark : base);
    if (rng() < 0.18) dot(ctx, ox + x, oy + depth + 1, dark);
  }
  for (let i = 0; i < 10; i += 1) {
    dot(ctx, ox + Math.floor(rng() * TILE), oy + 6 + Math.floor(rng() * 10), rng() < 0.5 ? light : dark);
  }
}

function paintDirt(ctx, ox, oy, rng) {
  field(ctx, ox, oy, rng, PALETTE.dirt, 60);
  for (let i = 0; i < 8; i += 1) {
    const x = ox + Math.floor(rng() * 14);
    const y = oy + Math.floor(rng() * 14);
    ctx.fillStyle = '#5b4534';
    ctx.fillRect(x, y, 2, 1);
  }
}

function paintStone(ctx, ox, oy, rng) {
  field(ctx, ox, oy, rng, PALETTE.stone, 64);
  // Slate cracks: two short, jagged fault lines.
  for (let line = 0; line < 2; line += 1) {
    let x = ox + 2 + Math.floor(rng() * 11);
    let y = oy + Math.floor(rng() * TILE);
    for (let step = 0; step < 7; step += 1) {
      dot(ctx, x, y, '#4c545f');
      dot(ctx, x + 1, y, '#7f8994');
      x += rng() < 0.5 ? 1 : -1;
      y += 1;
      if (x < ox || x > ox + 14 || y > oy + 15) break;
    }
  }
}

function paintLogSide(ctx, ox, oy, rng) {
  const [base, light, dark, accent] = PALETTE.logSide;
  ctx.fillStyle = base;
  ctx.fillRect(ox, oy, TILE, TILE);
  for (let x = 0; x < TILE; x += 1) {
    const shade = rng();
    ctx.fillStyle = shade < 0.3 ? dark : shade < 0.75 ? base : light;
    ctx.fillRect(ox + x, oy, 1, TILE);
  }
  for (let i = 0; i < 6; i += 1) {
    const x = ox + Math.floor(rng() * TILE);
    const y = oy + Math.floor(rng() * 10);
    ctx.fillStyle = rng() < 0.5 ? accent : dark;
    ctx.fillRect(x, y, 1, 3 + Math.floor(rng() * 4));
  }
}

function paintLogTop(ctx, ox, oy, rng) {
  const [base, dark, light] = PALETTE.logTop;
  ctx.fillStyle = base;
  ctx.fillRect(ox, oy, TILE, TILE);
  // Growth rings around the driftwood's heart.
  const cx = ox + 7.5;
  const cy = oy + 7.5;
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.2) dot(ctx, ox + x, oy + y, dark);
      else if (Math.abs(d - 2) < 0.6 || Math.abs(d - 4.2) < 0.6) dot(ctx, ox + x, oy + y, dark);
      else if (Math.abs(d - 5.6) < 0.5) dot(ctx, ox + x, oy + y, light);
    }
  }
  dot(ctx, Math.round(cx), Math.round(cy), '#5f452b');
  for (let i = 0; i < 8; i += 1) dot(ctx, ox + Math.floor(rng() * TILE), oy + Math.floor(rng() * TILE), dark);
}

function paintLeaves(ctx, ox, oy, rng) {
  const [base, light, dark, accent] = PALETTE.leaves;
  field(ctx, ox, oy, rng, PALETTE.leaves, 80);
  for (let i = 0; i < 18; i += 1) {
    const x = ox + Math.floor(rng() * TILE);
    const y = oy + Math.floor(rng() * TILE);
    const size = rng() < 0.4 ? 2 : 1;
    ctx.fillStyle = rng() < 0.5 ? light : accent;
    ctx.fillRect(x, y, size, 1);
    if (size === 2) dot(ctx, x + 1, y + 1, dark);
  }
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = '#163a2e';
    ctx.fillRect(ox + Math.floor(rng() * 13), oy + Math.floor(rng() * 13), 2, 1);
  }
}

function paintCoral(ctx, ox, oy, rng) {
  const [base, light, dark, accent] = PALETTE.coral;
  field(ctx, ox, oy, rng, PALETTE.coral, 58);
  // Polyp gardens: little stalks that fork, each tip a bright bud.
  for (let stalk = 0; stalk < 5; stalk += 1) {
    let x = ox + 2 + Math.floor(rng() * 12);
    let y = oy + 15;
    const height = 4 + Math.floor(rng() * 7);
    for (let step = 0; step < height; step += 1) {
      dot(ctx, x, y, rng() < 0.35 ? accent : dark);
      dot(ctx, x + 1, y, base);
      y -= 1;
      if (rng() < 0.3) x += rng() < 0.5 ? 1 : -1;
      x = Math.max(ox + 1, Math.min(ox + 14, x));
      if (y < oy) break;
    }
    ctx.fillStyle = rng() < 0.5 ? light : accent;
    ctx.fillRect(x, Math.max(oy, y), 2, 2);
  }
  // A few orange polyps opening on the surface.
  for (let i = 0; i < 7; i += 1) {
    const x = ox + 1 + Math.floor(rng() * 14);
    const y = oy + 1 + Math.floor(rng() * 14);
    dot(ctx, x, y, accent);
    dot(ctx, x + 1, y, light);
    dot(ctx, x, y + 1, light);
  }
}

function paintPearl(ctx, ox, oy, rng) {
  const [base, light, dark, accent] = PALETTE.pearl;
  field(ctx, ox, oy, rng, PALETTE.pearl, 34);
  // Iridescent shell rings around a cold, bright heart.
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.4) dot(ctx, ox + x, oy + y, dark);
      else if (Math.abs(d - 3.4) < 0.55) dot(ctx, ox + x, oy + y, accent);
      else if (Math.abs(d - 5.8) < 0.5) dot(ctx, ox + x, oy + y, dark);
      else if (d < 2.2) dot(ctx, ox + x, oy + y, light);
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 6, oy + 6, 4, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(ox + 7, oy + 7, 2, 2);
  for (let i = 0; i < 5; i += 1) {
    dot(ctx, ox + Math.floor(rng() * TILE), oy + Math.floor(rng() * TILE), dark);
  }
}

/** Paint the atlas and return it with helpers for UVs and HUD icons. */
export function createBlockAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS;
  canvas.height = ATLAS;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const painters = [
    (ox, oy) => paintSand(ctx, ox, oy, speckle(11)),
    (ox, oy) => paintGrassTop(ctx, ox, oy, speckle(23)),
    (ox, oy) => paintGrassSide(ctx, ox, oy, speckle(37)),
    (ox, oy) => paintDirt(ctx, ox, oy, speckle(41)),
    (ox, oy) => paintStone(ctx, ox, oy, speckle(53)),
    (ox, oy) => paintLogSide(ctx, ox, oy, speckle(67)),
    (ox, oy) => paintLogTop(ctx, ox, oy, speckle(71)),
    (ox, oy) => paintLeaves(ctx, ox, oy, speckle(83)),
    (ox, oy) => paintCoral(ctx, ox, oy, speckle(97)),
    (ox, oy) => paintPearl(ctx, ox, oy, speckle(103)),
  ];
  painters.forEach((paint, index) => paintTile(ctx, index, paint));

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  /** The UV rectangle of a tile: [u0, v0, u1, v1], measured from the atlas's bottom-left. */
  function tileRect(name) {
    const index = TILE_INDEX[name];
    const col = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const pad = 0.5 / ATLAS;
    const u0 = (col * TILE) / ATLAS + pad;
    const u1 = ((col + 1) * TILE) / ATLAS - pad;
    // CanvasTexture flips Y, so the first atlas row is the top of the texture.
    const v1 = 1 - (row * TILE) / ATLAS - pad;
    const v0 = 1 - ((row + 1) * TILE) / ATLAS + pad;
    return [u0, v0, u1, v1];
  }

  /** A small square picture of one tile, for the hotbar. */
  function icon(name) {
    const index = TILE_INDEX[name];
    const col = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const small = document.createElement('canvas');
    small.width = 48;
    small.height = 48;
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(canvas, col * TILE, row * TILE, TILE, TILE, 0, 0, 48, 48);
    return small.toDataURL('image/png');
  }

  return { texture, tileRect, icon };
}
