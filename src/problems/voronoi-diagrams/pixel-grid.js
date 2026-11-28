// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { BOX } from './cells.js';

export const meta = { id: 'pixel-grid', name: 'Nearest site for every pixel (brute force)' };

export const pseudocode = [
  'cover the area with a grid of small squares',
  'for each square:',
  '    measure the distance from its centre to every site',
  '    colour the square by the nearest site',
  'squares next to a different colour trace the cell boundaries',
];

const SIZE = 10; // square side, in drawing units

/** Colour every small square of the area by its nearest site. Approximate, and n distance computations per square. */
export function solve(points) {
  const trace = createTrace(1500);
  const cols = Math.ceil((BOX.x1 - BOX.x0) / SIZE);
  const rows = Math.ceil((BOX.y1 - BOX.y0) / SIZE);
  const owner = [];
  let distances = 0;
  if (!points.length) return { grid: { size: SIZE, cols, rows, owner }, summary: { 'Distance computations': 0, Squares: 0 }, trace: trace.finish({ line: 5, note: 'No sites.' }) };
  trace.push({ line: 1, note: `${cols} × ${rows} squares of side ${SIZE}.` });
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const q = { x: c * SIZE + SIZE / 2, y: r * SIZE + SIZE / 2 };
      let best = 0;
      let bd = Infinity;
      for (let i = 0; i < points.length; i++) {
        distances++;
        const d = (points[i].x - q.x) ** 2 + (points[i].y - q.y) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      owner.push(best);
    }
    if (r % 4 === 3 || r === rows - 1) trace.push({ line: 4, shapes: boundary(owner, cols, r + 1), vars: { rows: r + 1, 'distance computations': distances }, note: `Rows 1 to ${r + 1} done.` });
  }
  return {
    grid: { size: SIZE, cols, rows, owner },
    summary: { 'Distance computations': distances, Squares: owner.length },
    trace: trace.finish({ line: 5, shapes: boundary(owner, cols, rows), vars: { squares: owner.length, 'distance computations': distances }, note: `${owner.length} squares × ${points.length} sites = ${distances} distance computations. Boundaries are only as sharp as the squares.` }),
  };
}

/** Squares whose right or lower neighbour belongs to a different site, as drawing shapes. */
function boundary(owner, cols, rowsDone) {
  const out = [];
  for (let r = 0; r < rowsDone; r++) {
    for (let c = 0; c < cols; c++) {
      const k = r * cols + c;
      const right = c + 1 < cols && owner[k + 1] !== owner[k];
      const down = r + 1 < rowsDone && owner[k + cols] !== owner[k];
      if (right || down) out.push({ type: 'rect', cls: 'hot', x: c * SIZE + 3, y: r * SIZE + 3, w: SIZE - 6, h: SIZE - 6 });
    }
  }
  return out;
}
