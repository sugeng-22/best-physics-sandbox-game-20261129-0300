// Rigid bodies that live alongside the cell grid: wooden crates and stone
// balls with gravity, stacking, friction, buoyancy in liquids, burning
// when they touch fire or lava, and impulses from explosions.

import { MAT, categoryOf } from './materials.js';

const GRAVITY = 0.32;

export class Body {
  constructor(kind, x, y, size) {
    this.kind = kind; // 'box' (wood crate) or 'ball' (stone)
    this.x = x;
    this.y = y;
    this.size = size; // box: side length; ball: radius, in cells
    this.vx = 0;
    this.vy = 0;
    this.resting = false;
    this.burn = 0;
    this.dead = false;
    this.mass = kind === 'ball' ? size * size * 2.2 : size * size * 0.7;
  }

  half() {
    return this.kind === 'ball' ? this.size * 0.88 : this.size / 2;
  }

  bounds() {
    const h = this.half();
    return { left: this.x - h, right: this.x + h, top: this.y - h, bottom: this.y + h };
  }
}

export class BodyWorld {
  constructor() {
    this.bodies = [];
    this.onIgnite = null; // callback(body) for sound hooks
  }

  spawnBox(x, y, size) {
    const body = new Body('box', x, y, size || 7);
    this.bodies.push(body);
    return body;
  }

  spawnBall(x, y, radius) {
    const body = new Body('ball', x, y, radius || 4);
    this.bodies.push(body);
    return body;
  }

  clear() {
    this.bodies.length = 0;
  }

  applyBlast(cx, cy, radius) {
    for (const body of this.bodies) {
      const dx = body.x - cx;
      const dy = body.y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const reach = radius + body.half() + 6;
      if (dist > reach) continue;
      const power = (1 - dist / reach) * 9;
      body.vx += (dx / dist) * power;
      body.vy += (dy / dist) * power - power * 0.45;
      body.resting = false;
    }
  }

  step(world, rng) {
    for (const body of this.bodies) {
      this.stepBody(world, body, rng);
    }
    this.resolveBodyPairs();
    // Burned-out crates become a puff of fire cells and are removed.
    for (const body of this.bodies) {
      if (body.dead) scatterBodyAsFire(world, body, rng);
    }
    this.bodies = this.bodies.filter((b) => !b.dead);
  }

  stepBody(world, body, rng) {
    const medium = sampleMedium(world, body);
    body.vy += GRAVITY * (medium.liquid > 0.35 && body.kind === 'box' ? 0.25 : 1);
    if (medium.liquid > 0.3) {
      body.vx *= 0.94;
      body.vy *= body.kind === 'box' ? 0.9 : 0.96;
      if (body.kind === 'box') body.vy -= 0.055 * medium.liquid; // crates float
    }
    body.vx = clamp(body.vx, -14, 14);
    body.vy = clamp(body.vy, -14, 16);

    moveAxis(world, body, 'x');
    moveAxis(world, body, 'y');

    if (body.resting) body.vx *= 0.82;
    if (Math.abs(body.vx) < 0.02) body.vx = 0;

    // Fire and lava licking the body build up burn; crates catch, balls don't.
    if (body.kind === 'box' && medium.hot > 0) {
      body.burn += medium.hot;
      if (body.burn > 55) {
        body.dead = true;
        if (this.onIgnite) this.onIgnite(body);
      }
    } else if (body.burn > 0) {
      body.burn -= 1;
    }
  }

  resolveBodyPairs() {
    const list = this.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        resolvePair(list[i], list[j]);
      }
    }
  }
}

function resolvePair(a, b) {
  const ab = a.bounds();
  const bb = b.bounds();
  const overlapX = Math.min(ab.right, bb.right) - Math.max(ab.left, bb.left);
  const overlapY = Math.min(ab.bottom, bb.bottom) - Math.max(ab.top, bb.top);
  if (overlapX <= 0 || overlapY <= 0) return;
  const totalMass = a.mass + b.mass;
  if (overlapY <= overlapX) {
    // Vertical contact: separate, and let the upper body rest on the lower.
    const dir = a.y < b.y ? -1 : 1;
    a.y += (dir * overlapY * b.mass) / totalMass;
    b.y -= (dir * overlapY * a.mass) / totalMass;
    const upper = dir < 0 ? a : b;
    const lower = dir < 0 ? b : a;
    if (upper.vy > lower.vy) upper.vy = lower.vy;
    if (Math.abs(upper.vy) < 0.4) upper.resting = true;
  } else {
    const dir = a.x < b.x ? -1 : 1;
    a.x += (dir * overlapX * b.mass) / totalMass;
    b.x -= (dir * overlapX * a.mass) / totalMass;
    const rel = a.vx - b.vx;
    a.vx -= (rel * 0.4 * b.mass) / totalMass;
    b.vx += (rel * 0.4 * a.mass) / totalMass;
  }
}

// Move along one axis, then push out of any solid cell or world edge.
function moveAxis(world, body, axis) {
  if (axis === 'x') body.x += body.vx;
  else body.y += body.vy;

  const b = body.bounds();
  // World edges: floor and walls are solid, the sky is open.
  if (b.left < 0) { body.x -= b.left; body.vx = 0; }
  if (b.right > world.width) { body.x -= b.right - world.width; body.vx = 0; }
  if (b.bottom > world.height) {
    body.y -= b.bottom - world.height;
    body.vy = 0;
    body.resting = true;
  }
  if (b.top < -40) { body.y = -40 + body.half(); body.vy = Math.max(body.vy, 0); }

  const bb = body.bounds();
  const x0 = Math.max(0, Math.floor(bb.left));
  const x1 = Math.min(world.width - 1, Math.floor(bb.right - 0.001));
  const y0 = Math.max(0, Math.floor(bb.top));
  const y1 = Math.min(world.height - 1, Math.floor(bb.bottom - 0.001));
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      if (categoryOf(world.get(cx, cy)) !== 'static') continue;
      if (axis === 'y') {
        if (body.vy > 0) { body.y = cy - body.half() - 0.01; body.resting = true; }
        else if (body.vy < 0) { body.y = cy + 1 + body.half() + 0.01; }
        body.vy = 0;
      } else {
        if (body.vx > 0) body.x = cx - body.half() - 0.01;
        else if (body.vx < 0) body.x = cx + 1 + body.half() + 0.01;
        body.vx = 0;
      }
      return;
    }
  }
  if (axis === 'y' && body.vy !== 0) body.resting = false;
}

// What the body is sitting in: fraction of its area over liquid, and how
// much fire or lava touches it.
function sampleMedium(world, body) {
  const b = body.bounds();
  let cells = 0;
  let liquid = 0;
  let hot = 0;
  const x0 = Math.max(0, Math.floor(b.left));
  const x1 = Math.min(world.width - 1, Math.floor(b.right));
  const y0 = Math.max(0, Math.floor(b.top));
  const y1 = Math.min(world.height - 1, Math.floor(b.bottom));
  for (let cy = y0; cy <= y1; cy += 2) {
    for (let cx = x0; cx <= x1; cx += 2) {
      cells++;
      const id = world.get(cx, cy);
      const cat = categoryOf(id);
      if (cat === 'liquid' && id !== MAT.LAVA) liquid++;
      if (id === MAT.FIRE || id === MAT.LAVA) hot++;
    }
  }
  if (cells === 0) return { liquid: 0, hot: 0 };
  return { liquid: liquid / cells, hot: hot > 0 ? 1 : 0 };
}

function scatterBodyAsFire(world, body, rng) {
  const b = body.bounds();
  for (let y = Math.floor(b.top); y < b.bottom; y++) {
    for (let x = Math.floor(b.left); x < b.right; x++) {
      if (world.get(x, y) === MAT.EMPTY && rng() < 0.6) {
        world.set(x, y, rng() < 0.7 ? MAT.FIRE : MAT.SMOKE, 30 + Math.floor(rng() * 40));
      }
    }
  }
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
