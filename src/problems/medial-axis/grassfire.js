// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { polygonProblem, quality, polygonShapes, outline, widest } from './polygon.js';
import { CELL, COLS, ROWS, centre, rasterise, isRidge } from './grid.js';

export const meta = { id: 'grassfire', name: 'Grassfire on a grid', exact: false };

export const pseudocode = [
  'lay a grid over the shape; cells outside get 0',
  'for each row top to bottom, each cell left to right:',
  '    D ← 1 + min(D north, D west)',
  'for each row bottom to top, each cell right to left:',
  '    D ← min(D, 1 + D south, 1 + D east)',
  'keep the cells whose D is a peak along their row or column',
  'return the kept cells',
];

/**
 * Two passes over a grid give each inside cell its city-block distance (in
 * cells) to the outside. The skeleton is read off the ridges of that map.
 */
export function solve(points) {
  const poly = points;
  const trace = createTrace(1500);
  const bad = polygonProblem(poly);
  if (bad) return { error: `The points must form a simple polygon: ${bad}.` };
  const base = { ...outline(poly), hideIndexLabels: poly.length > 30 };
  if (poly.length < 3) {
    return { axis: [], summary: quality([], poly), trace: trace.finish({ line: 7, ...base, note: 'Fewer than 3 corners: there is no shape.' }) };
  }
  const isIn = rasterise(poly);
  const D = isIn.map((row) => row.map(() => 0));
  let updates = 0;
  const get = (r, c) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? 0 : D[r][c]);
  const scan = (r) => ({ type: 'line', x1: 0, y1: (r + 0.5) * CELL, x2: 600, y2: (r + 0.5) * CELL, cls: 'hot' });
  const shapes = polygonShapes(poly);
  const insideCount = isIn.flat().filter(Boolean).length;
  trace.push({ line: 1, ...base, shapes, vars: { 'cell size': CELL, 'cells inside': insideCount }, note: `${insideCount} grid cells of ${CELL} px have their centre inside the shape.` });
  let maxD = 0;
  for (let r = 0; r < ROWS; r++) {
    let any = false;
    for (let c = 0; c < COLS; c++) {
      if (!isIn[r][c]) continue;
      D[r][c] = 1 + Math.min(get(r - 1, c), get(r, c - 1));
      updates++;
      any = true;
      maxD = Math.max(maxD, D[r][c]);
    }
    if (any) trace.push({ line: 3, ...base, shapes: [...shapes, scan(r)], vars: { row: r, 'largest D so far': maxD }, note: 'First pass: distance through the cells above and to the left.' });
  }
  maxD = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    let any = false;
    for (let c = COLS - 1; c >= 0; c--) {
      if (!isIn[r][c]) continue;
      D[r][c] = Math.min(D[r][c], 1 + get(r + 1, c), 1 + get(r, c + 1));
      updates++;
      any = true;
      maxD = Math.max(maxD, D[r][c]);
    }
    if (any) trace.push({ line: 5, ...base, shapes: [...shapes, scan(r)], vars: { row: r, 'largest D so far': maxD }, note: 'Second pass: also through the cells below and to the right.' });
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
    if (found) trace.push({ line: 6, ...base, shapes: [...shapes, ...dots, scan(r)], vars: { row: r, 'skeleton cells': axis.length }, note: `Row ${r}: ${found} cell${found === 1 ? ' is a' : 's are'} a peak along a row or column.` });
  }
  const q = quality(axis, poly);
  const w = widest(axis, poly);
  return {
    axis,
    summary: { ...q, 'Cell updates': updates },
    trace: trace.finish({
      line: 7,
      ...base,
      shapes: [...shapes, ...dots, ...(w ? [{ type: 'circle', x: w.x, y: w.y, r: w.r, cls: 'query' }] : [])],
      vars: { 'skeleton cells': axis.length, 'mean gap (px)': q['Mean gap (px)'] },
      note: `${axis.length} skeleton cells. The circle is the largest one centred on them that fits inside.`,
    }),
  };
}
