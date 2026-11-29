// Rendering: the cell grid is drawn into a small offscreen canvas one pixel
// per cell (colour picked from the material's variants by a position hash,
// fire and lava flickering with the frame), then scaled up crisp; rigid
// bodies and the brush cursor are drawn on top in display space.

import { MAT, MATERIALS } from './materials.js';

export const CELL_PX = 5;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.offscreen = document.createElement('canvas');
    this.offCtx = null;
    this.image = null;
  }

  prepare(world) {
    this.offscreen.width = world.width;
    this.offscreen.height = world.height;
    this.offCtx = this.offscreen.getContext('2d');
    this.image = this.offCtx.createImageData(world.width, world.height);
  }

  draw(world, bodies, brush) {
    if (!this.image) this.prepare(world);
    const { width, height } = world;
    const data = this.image.data;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = world.index(x, y);
        const id = world.type[i];
        const p = i * 4;
        if (id === MAT.EMPTY) {
          const shade = 14 + ((y * 7 + x * 3) % 5);
          data[p] = 13 + shade * 0.4;
          data[p + 1] = 17 + shade * 0.5;
          data[p + 2] = 26 + shade * 0.7;
          data[p + 3] = 255;
          continue;
        }
        const colors = MATERIALS[id].colors;
        let pick = hashCell(x, y) % colors.length;
        if (id === MAT.FIRE || id === MAT.LAVA) {
          pick = hashCell(x + world.frame, y + world.frame * 2) % colors.length;
        }
        const c = colors[pick];
        data[p] = c[0];
        data[p + 1] = c[1];
        data[p + 2] = c[2];
        data[p + 3] = 255;
        // Steam and smoke thin out as their life runs down.
        if ((id === MAT.SMOKE || id === MAT.STEAM) && world.life[i] < 22) {
          data[p] = (data[p] + 16) / 2;
          data[p + 1] = (data[p + 1] + 20) / 2;
          data[p + 2] = (data[p + 2] + 28) / 2;
        }
      }
    }
    this.offCtx.putImageData(this.image, 0, 0);
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.offscreen, 0, 0, this.canvas.width, this.canvas.height);
    drawBodies(ctx, bodies);
    if (brush && brush.inside) drawBrushCursor(ctx, brush);
  }
}

function drawBodies(ctx, bodies) {
  for (const body of bodies.bodies) {
    const cx = body.x * CELL_PX;
    const cy = body.y * CELL_PX;
    if (body.kind === 'ball') {
      const r = body.size * CELL_PX;
      const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.2, cx, cy, r);
      grad.addColorStop(0, '#c8ccd4');
      grad.addColorStop(0.6, '#8d929e');
      grad.addColorStop(1, '#5b606b');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2e323b';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const s = body.size * CELL_PX;
      const x = cx - s / 2;
      const y = cy - s / 2;
      const burnGlow = body.burn > 8 ? Math.min(1, body.burn / 55) : 0;
      ctx.fillStyle = burnGlow > 0.4 ? '#a8542c' : '#9a6b3a';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#5d3f1e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      ctx.strokeStyle = 'rgba(70, 45, 18, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + s - 3, y + s - 3);
      ctx.moveTo(x + s - 3, y + 3);
      ctx.lineTo(x + 3, y + s - 3);
      ctx.stroke();
      if (burnGlow > 0) {
        ctx.fillStyle = `rgba(255, 110, 30, ${burnGlow * 0.45})`;
        ctx.fillRect(x, y, s, s);
      }
    }
  }
}

function drawBrushCursor(ctx, brush) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(brush.x * CELL_PX, brush.y * CELL_PX, brush.radius * CELL_PX, 0, Math.PI * 2);
  ctx.stroke();
}

function hashCell(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0);
}
