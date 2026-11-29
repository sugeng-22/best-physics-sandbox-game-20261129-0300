// The cell grid: types, per-cell life counters, a frame stamp that keeps a
// moved cell from moving twice in one step, paint helpers, emitters that
// drip material into the world, and the explosion / firework burst effects.

import { MAT, MATERIALS } from './materials.js';

export const WORLD_W = 232;
export const WORLD_H = 140;

export class World {
  constructor() {
    this.width = WORLD_W;
    this.height = WORLD_H;
    this.type = new Uint8Array(this.width * this.height);
    this.life = new Uint8Array(this.width * this.height);
    this.stamp = new Int32Array(this.width * this.height);
    this.frame = 0;
    this.emitters = [];
    this.particleCount = 0;
  }

  index(x, y) {
    return y * this.width + x;
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x, y) {
    if (!this.inside(x, y)) return MAT.STONE;
    return this.type[this.index(x, y)];
  }

  set(x, y, id, life) {
    if (!this.inside(x, y)) return;
    const i = this.index(x, y);
    if (this.type[i] === MAT.EMPTY && id !== MAT.EMPTY) this.particleCount++;
    if (this.type[i] !== MAT.EMPTY && id === MAT.EMPTY) this.particleCount--;
    this.type[i] = id;
    this.life[i] = life === undefined ? defaultLife(id) : life;
  }

  clear() {
    this.type.fill(MAT.EMPTY);
    this.life.fill(0);
    this.emitters.length = 0;
    this.particleCount = 0;
  }

  // Paint a filled disc of material; static and powder materials overwrite
  // anything, fluids and fire only settle into empty or lighter cells.
  paint(cx, cy, radius, id, rng) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inside(x, y)) continue;
        if (id === MAT.EMPTY) {
          this.set(x, y, MAT.EMPTY);
          continue;
        }
        const current = this.get(x, y);
        const category = MATERIALS[id].category;
        if (category === 'static' || category === 'powder') {
          if (rng() < 0.9) this.set(x, y, id);
        } else if (current === MAT.EMPTY) {
          if (rng() < 0.75) this.set(x, y, id);
        }
      }
    }
  }

  fillRect(x0, y0, w, h, id) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) this.set(x, y, id);
    }
  }

  addEmitter(x, y, id, ticks) {
    this.emitters.push({ x, y, id, ticks });
  }

  runEmitters() {
    for (const e of this.emitters) {
      if (e.ticks <= 0) continue;
      e.ticks--;
      if (this.get(e.x, e.y) === MAT.EMPTY) this.set(e.x, e.y, e.id);
    }
    this.emitters = this.emitters.filter((e) => e.ticks > 0);
  }

  // A blast: clears and ignites a disc, sparing stone, and kicks any rigid
  // bodies the caller passes in. Returns the centre for the sound hook.
  explode(cx, cy, radius, rng, bodies) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inside(x, y)) continue;
        const id = this.get(x, y);
        if (id === MAT.STONE) continue;
        const force = 1 - dist / (radius + 1);
        if (id !== MAT.EMPTY && MATERIALS[id].flammability > 0) {
          this.set(x, y, MAT.FIRE, 30 + Math.floor(rng() * 40));
        } else if (rng() < force * 1.25) {
          this.set(x, y, rng() < 0.3 ? MAT.FIRE : MAT.EMPTY, 18 + Math.floor(rng() * 26));
        }
        if (dist > radius - 2 && rng() < 0.4) this.set(x, y, MAT.SMOKE);
      }
    }
    if (bodies) bodies.applyBlast(cx, cy, radius);
  }

  // A firework burst: a ring of fire and sparks that harms no terrain.
  burst(cx, cy, rng) {
    const sparks = 46;
    for (let n = 0; n < sparks; n++) {
      const angle = (n / sparks) * Math.PI * 2 + rng() * 0.2;
      const dist = 4 + rng() * 9;
      const x = Math.round(cx + Math.cos(angle) * dist);
      const y = Math.round(cy + Math.sin(angle) * dist * 0.8);
      if (this.inside(x, y) && this.get(x, y) === MAT.EMPTY) {
        this.set(x, y, MAT.FIRE, 34 + Math.floor(rng() * 40));
      }
    }
    for (let n = 0; n < 10; n++) {
      const x = cx + Math.floor(rng() * 7) - 3;
      const y = cy + Math.floor(rng() * 5) - 2;
      if (this.inside(x, y) && this.get(x, y) === MAT.EMPTY) this.set(x, y, MAT.SMOKE);
    }
  }
}

export function defaultLife(id) {
  switch (id) {
    case MAT.FIRE: return 26 + Math.floor(Math.random() * 34);
    case MAT.SMOKE: return 60 + Math.floor(Math.random() * 80);
    case MAT.STEAM: return 50 + Math.floor(Math.random() * 60);
    default: return 0;
  }
}

// A tiny deterministic rng (mulberry32) so scenes settle the same way on
// every load and the pre-stepped screenshot states are reproducible.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
