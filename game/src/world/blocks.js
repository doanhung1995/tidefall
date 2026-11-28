// Every block TIDEFALL knows. A block is an id, a name the HUD can show, the canvas tiles its
// six faces are painted with, and whether it stops the player. Coral and pearls are the twist's
// two special blocks: coral cannot be broken and holds water out, pearls are the treasure.

export const AIR = 0;
export const SAND = 1;
export const GRASS = 2;
export const DIRT = 3;
export const STONE = 4;
export const LOG = 5;
export const LEAVES = 6;
export const CORAL = 7;
export const PEARL = 8;

export const BLOCKS = {
  [AIR]: { name: 'air', solid: false },
  [SAND]: { name: 'Warm Sand', faces: { top: 'sand', side: 'sand', bottom: 'sand' }, solid: true },
  [GRASS]: {
    name: 'Tide Grass',
    faces: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' },
    solid: true,
  },
  [DIRT]: { name: 'Damp Earth', faces: { top: 'dirt', side: 'dirt', bottom: 'dirt' }, solid: true },
  [STONE]: { name: 'Slate', faces: { top: 'stone', side: 'stone', bottom: 'stone' }, solid: true },
  [LOG]: {
    name: 'Driftwood',
    faces: { top: 'log_top', side: 'log_side', bottom: 'log_top' },
    solid: true,
  },
  [LEAVES]: { name: 'Salt Leaves', faces: { top: 'leaves', side: 'leaves', bottom: 'leaves' }, solid: true },
  [CORAL]: {
    name: 'Living Coral',
    faces: { top: 'coral', side: 'coral', bottom: 'coral' },
    solid: true,
    coral: true,
    unbreakable: true,
  },
  [PEARL]: {
    name: 'Tide Pearl',
    faces: { top: 'pearl', side: 'pearl', bottom: 'pearl' },
    solid: true,
    glow: true,
    pearl: true,
  },
};

export function isSolid(id) {
  return id !== AIR && BLOCKS[id] !== undefined && BLOCKS[id].solid === true;
}

export function blockName(id) {
  return BLOCKS[id]?.name ?? 'nothing';
}
