// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseLines, cross, lineShape, pointStyle } from './lines.js';
import { VIEW_W, VIEW_H } from '../../viz/points-view.js';

export const meta = { id: 'face-splitting', name: 'Face splitting (cells as polygons)' };

export const pseudocode = [
  'B ← a rectangle containing every crossing point; cells ← [B]',
  'for each line l, in order:',
  '    for each cell C:',
  '        if l passes through the inside of C:',
  '            replace C by its two halves on either side of l',
  'F ← number of cells; V ← corners of cells inside B; E ← V + F − 1',
  'return the cells, V, E, F',
];

/** Split a convex polygon by the line a·x + b·y = c. Returns [inside-negative, inside-positive] or null if the line misses its interior. */
function split(poly, l, eps) {
  const s = poly.map((p) => l.a * p.x + l.b * p.y - l.c);
  if (!s.some((v) => v > eps) || !s.some((v) => v < -eps)) return null;
  const neg = [];
  const pos = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const sp = s[i];
    const sq = s[(i + 1) % poly.length];
    if (sp <= eps) neg.push(p);
    if (sp >= -eps) pos.push(p);
    if ((sp > eps && sq < -eps) || (sp < -eps && sq > eps)) {
      const t = sp / (sp - sq);
      const m = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
      neg.push(m);
      pos.push(m);
    }
  }
  return [neg, pos];
}

/**
 * Build the cells themselves. Keep every cell as a convex polygon, clipped
 * to a box that contains all the crossing points, and cut each cell the new
 * line passes through. This version tests every cell for every line; the
 * textbook method instead walks only the cells the line crosses.
 */
export function solve(points) {
  const { lines } = parseLines(points);
  const n = lines.length;
  const trace = createTrace(1500);
  const style = pointStyle(points, lines);

  // A box around the view and every crossing point, with a margin.
  let x0 = 0;
  let y0 = 0;
  let x1 = VIEW_W;
  let y1 = VIEW_H;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const p = cross(lines[i], lines[j]);
      if (!p) continue;
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
  const pad = 50 + 0.05 * Math.max(x1 - x0, y1 - y0);
  [x0, y0, x1, y1] = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  const extent = Math.max(x1 - x0, y1 - y0, 1);

  let cells = [[{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]];
  let tests = 0;
  // Neighbouring cells lie on opposite sides of one line, so the parity of
  // "how many lines is this cell on the positive side of" two-colours them.
  const shade = (c, upto) => {
    const m = c.reduce((acc, p) => ({ x: acc.x + p.x / c.length, y: acc.y + p.y / c.length }), { x: 0, y: 0 });
    let k = 0;
    for (const l of upto) if (l.a * m.x + l.b * m.y > l.c) k++;
    return k % 2 ? 'hull' : 'region';
  };
  const view = (hot, upto = []) => cells.map((c, k) => ({ type: 'polygon', pts: c, cls: hot?.has(k) ? 'query' : shade(c, upto) }));
  trace.push({ line: 1, ...style, shapes: view(), vars: { cells: 1 }, note: 'Start with one cell: a box big enough to hold every crossing point.' });

  const done = [];
  for (const l of lines) {
    const eps = 1e-9 * (Math.abs(l.a) + Math.abs(l.b)) * extent;
    const next = [];
    const hot = new Set();
    for (const c of cells) {
      tests++;
      const halves = split(c, l, eps);
      if (halves) {
        hot.add(next.length).add(next.length + 1);
        next.push(halves[0], halves[1]);
      } else next.push(c);
    }
    cells = next;
    done.push(l);
    trace.push({
      line: 5,
      ...style,
      shapes: [...view(hot, done), ...done.map((m) => lineShape(m, m === l ? 'hot' : 'muted'))].filter(Boolean),
      vars: { line: l.name, 'cell tests': tests, cells: cells.length },
      note: `${l.name} passes through ${hot.size / 2} cell${hot.size === 2 ? '' : 's'} and splits each in two: ${cells.length} cells now.`,
    });
  }

  // Vertices: cell corners strictly inside the box, merged when they coincide.
  const tol = 1e-6 * extent;
  const inside = (p) => p.x > x0 + tol && p.x < x1 - tol && p.y > y0 + tol && p.y < y1 - tol;
  const corners = [];
  for (const c of cells)
    for (const p of c) {
      if (inside(p) && !corners.some((q) => Math.abs(q.x - p.x) <= tol && Math.abs(q.y - p.y) <= tol)) corners.push(p);
    }
  const F = cells.length;
  const V = corners.length;
  const E = V + F - 1;
  const final = [...view(null, lines), ...lines.map((m) => lineShape(m, 'muted')), ...corners.map((p) => ({ type: 'circle', x: p.x, y: p.y, r: 4, cls: 'good' }))].filter(Boolean);
  trace.push({ line: 6, ...style, shapes: final, vars: { V, F, E }, note: `${F} cells and ${V} vertices, so Euler's formula gives E = V + F − 1 = ${E}.` });
  return {
    vertices: V,
    edges: E,
    faces: F,
    cells,
    summary: { Lines: n, Vertices: V, Edges: E, Faces: F, 'Cell tests': tests },
    trace: trace.finish({ line: 7, ...style, shapes: final, vars: { V, E, F }, note: `Done: ${F} cells. Cells that reach the box edge are the unbounded ones.` }),
  };
}
