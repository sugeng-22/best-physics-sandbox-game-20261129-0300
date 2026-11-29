// The cellular simulation: one step moves every powder, liquid, gas and
// fire cell once, then resolves the reactions between neighbours — fire
// ignites fuel, lava melts ice and boils water into steam, water turns
// lava to stone, acid eats through stone and sand.

import { MAT, MATERIALS, categoryOf, densityOf, isFlammable } from './materials.js';

export function stepSimulation(world, rng, bodies) {
  world.frame++;
  const { width, height, type, life, stamp } = world;

  const swap = (x1, y1, x2, y2) => {
    const a = world.index(x1, y1);
    const b = world.index(x2, y2);
    const t = type[a]; type[a] = type[b]; type[b] = t;
    const l = life[a]; life[a] = life[b]; life[b] = l;
    stamp[a] = world.frame;
    stamp[b] = world.frame;
  };

  const canFlowInto = (x, y, myDensity) => {
    if (!world.inside(x, y)) return false;
    const id = world.get(x, y);
    if (id === MAT.EMPTY) return true;
    const cat = categoryOf(id);
    if ((cat === 'liquid' || cat === 'gas') && densityOf(id) < myDensity) return true;
    return false;
  };

  // Powders and liquids, bottom row first so things fall one cell a step.
  for (let y = height - 1; y >= 0; y--) {
    const leftFirst = rng() < 0.5;
    for (let xi = 0; xi < width; xi++) {
      const x = leftFirst ? xi : width - 1 - xi;
      const i = world.index(x, y);
      if (stamp[i] === world.frame) continue;
      const id = type[i];
      if (id === MAT.EMPTY) continue;
      const cat = categoryOf(id);
      if (cat === 'powder') updatePowder(world, x, y, id, rng, swap, canFlowInto);
      else if (cat === 'liquid') updateLiquid(world, x, y, id, rng, swap, canFlowInto, bodies);
      else if (cat === 'fire') updateFire(world, x, y, rng, swap, bodies);
      else if (cat === 'static') updateStatic(world, x, y, id, rng);
    }
  }

  // Gases, top row first so they rise one cell a step.
  for (let y = 0; y < height; y++) {
    const leftFirst = rng() < 0.5;
    for (let xi = 0; xi < width; xi++) {
      const x = leftFirst ? xi : width - 1 - xi;
      const i = world.index(x, y);
      if (stamp[i] === world.frame) continue;
      const id = type[i];
      if (id !== MAT.EMPTY && categoryOf(id) === 'gas') updateGas(world, x, y, id, rng, swap);
    }
  }

  world.runEmitters();
}

function updatePowder(world, x, y, id, rng, swap, canFlowInto) {
  const myDensity = densityOf(id);
  if (canFlowInto(x, y + 1, myDensity)) {
    swap(x, y, x, y + 1);
    return;
  }
  const dir = rng() < 0.5 ? 1 : -1;
  if (canFlowInto(x + dir, y + 1, myDensity) && world.get(x + dir, y) !== MAT.STONE) {
    swap(x, y, x + dir, y + 1);
  } else if (canFlowInto(x - dir, y + 1, myDensity) && world.get(x - dir, y) !== MAT.STONE) {
    swap(x, y, x - dir, y + 1);
  }
}

function updateLiquid(world, x, y, id, rng, swap, canFlowInto, bodies) {
  // Lava creeps: it only reconsiders its position every other frame.
  if (id === MAT.LAVA && (world.frame + x + y) % 2 === 0) {
    reactLiquid(world, x, y, id, rng, bodies);
    return;
  }
  const myDensity = densityOf(id);
  if (canFlowInto(x, y + 1, myDensity)) {
    swap(x, y, x, y + 1);
    reactLiquid(world, x, y + 1, id, rng, bodies);
    return;
  }
  const dir = rng() < 0.5 ? 1 : -1;
  for (const d of [dir, -dir]) {
    if (canFlowInto(x + d, y + 1, myDensity)) {
      swap(x, y, x + d, y + 1);
      reactLiquid(world, x + d, y + 1, id, rng, bodies);
      return;
    }
  }
  // Spread sideways across supported ground, up to the dispersion range.
  const dispersion = MATERIALS[id].dispersion || 3;
  let cx = x;
  for (let step = 0; step < dispersion; step++) {
    const nx = cx + dir;
    if (!world.inside(nx, y)) break;
    const below = world.get(nx, y + 1);
    const supported = below !== MAT.EMPTY && categoryOf(below) !== 'gas';
    if (!supported) break;
    if (!canFlowInto(nx, y, myDensity)) break;
    cx = nx;
  }
  if (cx !== x) {
    swap(x, y, cx, y);
    reactLiquid(world, cx, y, id, rng, bodies);
  }
}

// Reactions a liquid triggers against its new neighbours.
function reactLiquid(world, x, y, id, rng, bodies) {
  for (const [nx, ny] of neighbours(x, y)) {
    const other = world.get(nx, ny);
    if (id === MAT.LAVA) {
      if (other === MAT.WATER || other === MAT.ACID) {
        world.set(nx, ny, MAT.STONE);
        if (rng() < 0.55) world.set(x, y, MAT.STEAM);
        return;
      }
      if (other === MAT.ICE) {
        world.set(nx, ny, MAT.WATER);
        return;
      }
      if (isFlammable(other) && rng() < MATERIALS[other].flammability * 6) {
        ignite(world, nx, ny, other, rng, bodies);
        return;
      }
    }
    if (id === MAT.ACID) {
      if ((other === MAT.STONE || other === MAT.SAND || other === MAT.WOOD) && rng() < 0.012) {
        world.set(nx, ny, MAT.EMPTY);
        world.set(x, y, rng() < 0.35 ? MAT.SMOKE : MAT.EMPTY);
        return;
      }
      if (other === MAT.WATER && rng() < 0.02) {
        world.set(x, y, MAT.STEAM);
        return;
      }
    }
    if (id === MAT.WATER && other === MAT.FIRE) {
      world.set(nx, ny, MAT.STEAM);
      return;
    }
  }
}

function updateFire(world, x, y, rng, swap, bodies) {
  const i = world.index(x, y);
  // Water anywhere adjacent douses the flame into steam.
  for (const [nx, ny] of neighbours(x, y)) {
    if (world.get(nx, ny) === MAT.WATER) {
      world.set(x, y, MAT.STEAM);
      return;
    }
  }
  // Spread: each flammable neighbour may catch.
  for (const [nx, ny] of neighbours(x, y)) {
    const other = world.get(nx, ny);
    if (isFlammable(other) && rng() < MATERIALS[other].flammability) {
      ignite(world, nx, ny, other, rng, bodies);
    }
    if (other === MAT.ICE && rng() < 0.05) world.set(nx, ny, MAT.WATER);
  }
  // Flicker upward into empty space.
  if (rng() < 0.45) {
    const dir = Math.floor(rng() * 3) - 1;
    if (world.get(x + dir, y - 1) === MAT.EMPTY) {
      swap(x, y, x + dir, y - 1);
      x = x + dir;
      y = y - 1;
    }
  }
  world.life[world.index(x, y)]--;
  if (world.life[world.index(x, y)] <= 0) {
    world.set(x, y, rng() < 0.3 ? MAT.SMOKE : MAT.EMPTY);
  }
}

function updateGas(world, x, y, id, rng, swap) {
  const i = world.index(x, y);
  world.life[i]--;
  if (world.life[i] <= 0) {
    // Steam condenses back to water as it dies; smoke just thins away.
    if (id === MAT.STEAM && rng() < 0.4) world.set(x, y, MAT.WATER);
    else world.set(x, y, MAT.EMPTY);
    return;
  }
  if (world.get(x, y - 1) === MAT.EMPTY && rng() < 0.8) {
    swap(x, y, x, y - 1);
    return;
  }
  const dir = rng() < 0.5 ? 1 : -1;
  if (world.get(x + dir, y - 1) === MAT.EMPTY) swap(x, y, x + dir, y - 1);
  else if (world.get(x - dir, y - 1) === MAT.EMPTY) swap(x, y, x - dir, y - 1);
  else if (world.get(x + dir, y) === MAT.EMPTY && rng() < 0.4) swap(x, y, x + dir, y);
}

function updateStatic(world, x, y, id, rng) {
  if (id === MAT.ICE) {
    for (const [nx, ny] of neighbours(x, y)) {
      const other = world.get(nx, ny);
      if (other === MAT.LAVA || (other === MAT.FIRE && rng() < 0.1)) {
        world.set(x, y, MAT.WATER);
        return;
      }
    }
  }
}

// Lighting a cell: gunpowder does not burn politely, it detonates.
export function ignite(world, x, y, id, rng, bodies) {
  if (id === MAT.GUNPOWDER) {
    world.set(x, y, MAT.EMPTY);
    world.explode(x, y, 7 + Math.floor(rng() * 4), rng, bodies);
    return;
  }
  const burnLife = id === MAT.WOOD ? 90 + Math.floor(rng() * 80) : 24 + Math.floor(rng() * 30);
  world.set(x, y, MAT.FIRE, burnLife);
}

function neighbours(x, y) {
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
}
