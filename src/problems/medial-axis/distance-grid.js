// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { polygonProblem, quality, polygonShapes, outline, widest, closestOnSegment } from './polygon.js';
import { CELL, COLS, ROWS, centre, rasterise, isRidge } from './grid.js';

export const meta = { id: 'distance-grid', name: 'Exact distances on a grid', exact: false };

export const pseudocode = [
  'lay a grid over the shape; cells outside get 0',
  'for each cell inside the shape:',
  '    D ← straight-line distance from its centre to the nearest edge',
  'keep the cells whose D is a peak along their row or column',
  'return the kept cells',
];

/**
 * The same ridge test as the grassfire method, but on true straight-line
 * distances, found by measuring every cell against every edge.
 */
export function solve(points) {
  const poly = points;
  const trace = createTrace(1500);
  const bad = polygonProblem(poly);
  if (bad) return { error: `The points must form a simple polygon: ${bad}.` };
  const base = { ...outline(poly), hideIndexLabels: poly.length > 30 };
  if (poly.length < 3) {
    return { axis: [], summary: quality([], poly), trace: trace.finish({ line: 5, ...base, note: 'Fewer than 3 corners: there is no shape.' }) };
  }
  const n = poly.length;
  const isIn = rasterise(poly);
  const D = isIn.map((row) => row.map(() => 0));
  let evals = 0;
  const shapes = polygonShapes(poly);
  const scan = (r) => ({ type: 'line', x1: 0, y1: (r + 0.5) * CELL, x2: 600, y2: (r + 0.5) * CELL, cls: 'hot' });
  trace.push({ line: 1, ...base, shapes, vars: { 'cell size': CELL }, note: `A grid of ${COLS} × ${ROWS} cells of ${CELL} px.` });
  for (let r = 0; r < ROWS; r++) {
    let any = false;
    for (let c = 0; c < COLS; c++) {
      if (!isIn[r][c]) continue;
      const p = centre(c, r);
      let d = Infinity;
      for (let i = 0; i < n; i++) {
        d = Math.min(d, closestOnSegment(p, poly[i], poly[(i + 1) % n]).d);
        evals++;
      }
      D[r][c] = d;
      any = true;
    }
    if (any) trace.push({ line: 3, ...base, shapes: [...shapes, scan(r)], vars: { row: r, 'distance evaluations': evals }, note: `Measure each inside cell of row ${r} against all ${n} edges.` });
  }
  const axis = [];
  const dots = [];
  for (let r = 0; r < ROWS; r++) {
    let found = 0;
    for (let c = 0; c < COLS; c++) {
      if (!isIn[r][c] || !isRidge(D, r, c)) continue;
      const p = centre(c, r);
      axis.push(p);
      dots.push({ type: 'circle', x: p.x, y: p.y, r: 2.5, cls: 'good' });
      found++;
    }
    if (found) trace.push({ line: 4, ...base, shapes: [...shapes, ...dots, scan(r)], vars: { row: r, 'skeleton cells': axis.length }, note: `Row ${r}: ${found} cell${found === 1 ? ' is a' : 's are'} a peak along a row or column.` });
  }
  const q = quality(axis, poly);
  const w = widest(axis, poly);
  return {
    axis,
    summary: { ...q, 'Distance evaluations': evals },
    trace: trace.finish({
      line: 5,
      ...base,
      shapes: [...shapes, ...dots, ...(w ? [{ type: 'circle', x: w.x, y: w.y, r: w.r, cls: 'query' }] : [])],
      vars: { 'skeleton cells': axis.length, 'mean gap (px)': q['Mean gap (px)'] },
      note: `${axis.length} skeleton cells. The circle is the largest one centred on them that fits inside.`,
    }),
  };
}
