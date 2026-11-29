// Pointer and keyboard input: painting with the brush, dropping crates and
// balls, setting off bombs, and the hotkeys for materials and brush size.

import { CELL_PX } from './render.js';
import { PALETTE } from './materials.js';

export class Input {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks; // { onPaint(x,y), onTap(x,y,tool), onKey(action) }
    this.pointerDown = false;
    this.pointerCell = { x: 0, y: 0, inside: false };
    this.lastCell = null;

    canvas.addEventListener('pointerdown', (ev) => {
      canvas.setPointerCapture(ev.pointerId);
      this.pointerDown = true;
      this.updatePointer(ev);
      this.hooks.onTap(this.pointerCell.x, this.pointerCell.y);
      this.lastCell = { ...this.pointerCell };
    });
    canvas.addEventListener('pointermove', (ev) => {
      this.updatePointer(ev);
      if (this.pointerDown && this.lastCell) {
        // Interpolate between the last and current cell so fast strokes
        // leave no gaps.
        const dx = this.pointerCell.x - this.lastCell.x;
        const dy = this.pointerCell.y - this.lastCell.y;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        for (let s = 1; s <= steps; s++) {
          this.hooks.onPaint(
            Math.round(this.lastCell.x + (dx * s) / steps),
            Math.round(this.lastCell.y + (dy * s) / steps),
          );
        }
        this.lastCell = { ...this.pointerCell };
      }
    });
    const release = () => {
      this.pointerDown = false;
      this.lastCell = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => {
      this.pointerCell.inside = false;
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === ' ') {
        ev.preventDefault();
        this.hooks.onKey('pause');
      } else if (ev.key === 'c' || ev.key === 'C') {
        this.hooks.onKey('clear');
      } else if (ev.key === '[') {
        this.hooks.onKey('brush-down');
      } else if (ev.key === ']') {
        this.hooks.onKey('brush-up');
      } else {
        const n = parseInt(ev.key, 10);
        if (n >= 1 && n <= PALETTE.length) this.hooks.onKey('material-' + (n - 1));
      }
    });
  }

  updatePointer(ev) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const px = (ev.clientX - rect.left) * scaleX;
    const py = (ev.clientY - rect.top) * scaleY;
    this.pointerCell.x = Math.floor(px / CELL_PX);
    this.pointerCell.y = Math.floor(py / CELL_PX);
    this.pointerCell.inside = px >= 0 && py >= 0 && px < this.canvas.width && py < this.canvas.height;
  }
}
