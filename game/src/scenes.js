// Demo scenes: one-click builds that show the sandbox alive within
// seconds — a volcano with a lava spring and a gunpowder shed, a glass
// aquarium with sinking sand and floating oil, a tower built to collapse,
// and a fireworks yard with a powder tower to light by hand.

import { MAT } from './materials.js';

export function buildVolcanoScene(world, bodies) {
  world.clear();
  bodies.clear();
  ground(world, 6);
  // Lake basin on the left, rimmed with stone.
  world.fillRect(4, 122, 44, 3, MAT.STONE);
  world.fillRect(4, 112, 3, 13, MAT.STONE);
  world.fillRect(45, 112, 3, 13, MAT.STONE);
  world.fillRect(7, 116, 38, 9, MAT.WATER);
  world.fillRect(7, 113, 38, 3, MAT.SAND);
  // The mountain: a stone cone with a lava heart and a crater spring.
  for (let y = 62; y < 134; y++) {
    const t = (y - 62) / 72;
    const half = 6 + t * 46;
    const cx = 108;
    world.fillRect(Math.floor(cx - half), y, Math.floor(half * 2), 1, MAT.STONE);
  }
  for (let y = 70; y < 128; y++) {
    const t = (y - 70) / 58;
    const half = 2 + t * 9;
    world.fillRect(Math.floor(108 - half), y, Math.floor(half * 2), 1, MAT.LAVA);
  }
  world.fillRect(100, 60, 17, 5, MAT.LAVA);
  world.addEmitter(104, 59, MAT.LAVA, 100000);
  world.addEmitter(108, 59, MAT.LAVA, 100000);
  world.addEmitter(112, 59, MAT.LAVA, 100000);
  // A lavafall channel carved down the right slope to a sand beach.
  world.fillRect(196, 128, 32, 6, MAT.SAND);
  // Wooden cabin and the ill-advised gunpowder shed at the mountain's foot.
  buildCabin(world, 168, 118);
  world.fillRect(206, 122, 16, 12, MAT.WOOD);
  world.fillRect(208, 125, 12, 9, MAT.GUNPOWDER);
  world.fillRect(204, 119, 20, 3, MAT.WOOD);
  // Ice floes in the lake, crates on the beach.
  world.fillRect(14, 112, 8, 3, MAT.ICE);
  world.fillRect(30, 112, 6, 3, MAT.ICE);
  bodies.spawnBox(186, 122, 7);
  bodies.spawnBox(186, 114, 7);
  bodies.spawnBall(58, 120, 4);
}

export function buildAquariumScene(world, bodies) {
  world.clear();
  bodies.clear();
  // Glass tank: stone walls and floor, open at the top.
  world.fillRect(18, 124, 196, 4, MAT.STONE);
  world.fillRect(18, 44, 3, 84, MAT.STONE);
  world.fillRect(211, 44, 3, 84, MAT.STONE);
  world.fillRect(21, 84, 190, 40, MAT.WATER);
  // Oil blobs drifting on the surface, ice cubes bobbing beside them.
  blob(world, 52, 82, 9, MAT.OIL);
  blob(world, 84, 83, 7, MAT.OIL);
  blob(world, 150, 82, 10, MAT.OIL);
  world.fillRect(112, 80, 10, 4, MAT.ICE);
  world.fillRect(178, 80, 8, 4, MAT.ICE);
  // A sand stream pours in from above and sinks through the water.
  world.addEmitter(112, 30, MAT.SAND, 900);
  world.addEmitter(116, 30, MAT.SAND, 900);
  // A lava lamp vent in the corner: lava meets water, stone and steam.
  world.fillRect(24, 118, 8, 6, MAT.LAVA);
  // A crate dropped in the tank, and a ball resting on the sand outside.
  bodies.spawnBox(64, 60, 8);
  bodies.spawnBox(160, 52, 7);
  bodies.spawnBall(226, 128, 4);
  ground(world, 4);
  // Stone legs so the tank stands on the ground instead of floating.
  world.fillRect(28, 128, 5, 8, MAT.STONE);
  world.fillRect(199, 128, 5, 8, MAT.STONE);
}

export function buildTowerScene(world, bodies) {
  world.clear();
  bodies.clear();
  ground(world, 6);
  // A tall alternating wood-and-stone tower, built to be knocked down.
  let y = 128;
  for (let level = 0; level < 9; level++) {
    const mat = level % 2 === 0 ? MAT.WOOD : MAT.STONE;
    const w = 34 - level * 2;
    world.fillRect(96 - Math.floor(w / 2), y - 6, w, 6, mat);
    y -= 6;
  }
  world.fillRect(88, y - 4, 16, 4, MAT.GUNPOWDER);
  // Powder barrels at the base and a ball perched at the top.
  world.fillRect(66, 120, 10, 14, MAT.WOOD);
  world.fillRect(68, 123, 6, 11, MAT.GUNPOWDER);
  world.fillRect(140, 120, 10, 14, MAT.WOOD);
  world.fillRect(142, 123, 6, 11, MAT.GUNPOWDER);
  bodies.spawnBall(96, y - 10, 4.5);
  // A crate pyramid beside the tower and a ramp with a rolling ball.
  bodies.spawnBox(176, 130, 8);
  bodies.spawnBox(186, 130, 8);
  bodies.spawnBox(181, 121, 8);
  for (let i = 0; i < 22; i++) world.set(28 + i, 128 - Math.floor(i / 2), MAT.STONE);
  bodies.spawnBall(34, 108, 4);
  // Sand dunes to soften the landing.
  world.fillRect(150, 131, 40, 3, MAT.SAND);
}

export function buildFireworksScene(world, bodies) {
  world.clear();
  bodies.clear();
  ground(world, 5);
  // Launch pads, crates of powder, and a tall powder tower to light.
  world.fillRect(30, 128, 18, 6, MAT.STONE);
  world.fillRect(96, 128, 18, 6, MAT.STONE);
  world.fillRect(162, 128, 18, 6, MAT.STONE);
  world.fillRect(196, 108, 14, 26, MAT.WOOD);
  world.fillRect(198, 111, 10, 23, MAT.GUNPOWDER);
  world.fillRect(194, 104, 18, 4, MAT.WOOD);
  bodies.spawnBox(56, 128, 7);
  bodies.spawnBox(66, 128, 7);
  bodies.spawnBox(61, 120, 7);
  bodies.spawnBall(128, 126, 4);
  // A fuse trail of powder leading to the tower.
  world.fillRect(150, 132, 48, 2, MAT.GUNPOWDER);
}

function ground(world, thickness) {
  world.fillRect(0, world.height - thickness, world.width, thickness, MAT.STONE);
  world.fillRect(0, world.height - thickness - 2, world.width, 2, MAT.SAND);
}

function blob(world, cx, cy, r, id) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r * 0.7) world.set(cx + dx, cy + dy, id);
    }
  }
}

function buildCabin(world, x, y) {
  world.fillRect(x, y, 3, 16, MAT.WOOD);
  world.fillRect(x + 15, y, 3, 16, MAT.WOOD);
  world.fillRect(x - 2, y - 4, 22, 4, MAT.WOOD);
  world.fillRect(x + 7, y + 6, 4, 10, MAT.EMPTY);
}
