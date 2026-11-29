// Material ids and the property table every other module reads.
// Categories drive the simulation: static cells never move, powders pile,
// liquids flow, gases rise, and fire is its own short-lived category.

export const MAT = {
  EMPTY: 0,
  STONE: 1,
  SAND: 2,
  WATER: 3,
  OIL: 4,
  WOOD: 5,
  FIRE: 6,
  SMOKE: 7,
  STEAM: 8,
  GUNPOWDER: 9,
  LAVA: 10,
  ICE: 11,
  ACID: 12,
};

// density decides which fluid sinks: a powder or liquid moves into a
// neighbouring fluid cell only when it is the denser of the two.
export const MATERIALS = {
  [MAT.STONE]: {
    name: 'Stone', category: 'static', density: 99, flammability: 0,
    colors: [[110, 112, 120], [97, 99, 107], [124, 126, 134], [103, 105, 111]],
  },
  [MAT.SAND]: {
    name: 'Sand', category: 'powder', density: 1.7, flammability: 0,
    colors: [[219, 184, 106], [209, 172, 92], [229, 196, 122], [214, 178, 98]],
  },
  [MAT.WATER]: {
    name: 'Water', category: 'liquid', density: 1.0, flammability: 0, dispersion: 5,
    colors: [[34, 102, 204], [44, 120, 224], [30, 92, 188], [40, 112, 216]],
  },
  [MAT.OIL]: {
    name: 'Oil', category: 'liquid', density: 0.8, flammability: 0.30, dispersion: 4,
    colors: [[56, 43, 29], [66, 51, 35], [47, 36, 24], [61, 47, 32]],
  },
  [MAT.WOOD]: {
    name: 'Wood', category: 'static', density: 99, flammability: 0.022,
    colors: [[133, 94, 51], [122, 84, 44], [144, 104, 60], [128, 89, 47]],
  },
  [MAT.FIRE]: {
    name: 'Fire', category: 'fire', density: -3, flammability: 0,
    colors: [[255, 94, 32], [255, 140, 40], [255, 196, 64], [232, 64, 24]],
  },
  [MAT.SMOKE]: {
    name: 'Smoke', category: 'gas', density: -2, flammability: 0,
    colors: [[92, 92, 98], [106, 106, 112], [78, 78, 84], [99, 99, 105]],
  },
  [MAT.STEAM]: {
    name: 'Steam', category: 'gas', density: -1.5, flammability: 0,
    colors: [[196, 205, 214], [210, 218, 226], [186, 196, 206], [203, 211, 220]],
  },
  [MAT.GUNPOWDER]: {
    name: 'Powder', category: 'powder', density: 1.6, flammability: 0.95,
    colors: [[58, 56, 62], [69, 67, 73], [48, 46, 52], [63, 61, 67]],
  },
  [MAT.LAVA]: {
    name: 'Lava', category: 'liquid', density: 2.6, flammability: 0, dispersion: 1,
    colors: [[255, 80, 20], [255, 116, 26], [255, 160, 40], [246, 96, 22]],
  },
  [MAT.ICE]: {
    name: 'Ice', category: 'static', density: 99, flammability: 0,
    colors: [[168, 216, 238], [186, 226, 246], [150, 204, 230], [176, 221, 242]],
  },
  [MAT.ACID]: {
    name: 'Acid', category: 'liquid', density: 1.15, flammability: 0, dispersion: 4,
    colors: [[86, 214, 84], [70, 198, 74], [104, 228, 96], [78, 206, 79]],
  },
};

// The palette the toolbar shows, in display order, with number-key shortcuts.
export const PALETTE = [
  MAT.SAND, MAT.WATER, MAT.OIL, MAT.WOOD, MAT.STONE,
  MAT.FIRE, MAT.GUNPOWDER, MAT.LAVA, MAT.ICE, MAT.ACID,
];

export function categoryOf(id) {
  if (id === MAT.EMPTY) return 'empty';
  return MATERIALS[id].category;
}

export function densityOf(id) {
  if (id === MAT.EMPTY) return 0;
  if (id === MAT.SMOKE || id === MAT.STEAM) return -1;
  return MATERIALS[id].density;
}

export function isFlammable(id) {
  return id !== MAT.EMPTY && MATERIALS[id].flammability > 0;
}
