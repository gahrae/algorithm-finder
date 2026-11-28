// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { queryRect, inside, dataIds, rectShape, classes, cornerLabels, result } from './common.js';
import { buildGrid } from '../nearest-neighbor-search/spatial.js';

export const meta = { id: 'grid', name: 'Uniform grid buckets' };

export const pseudocode = [
  'setup: drop every point into a square grid of cells (about 2 points per cell)',
  'for each cell that overlaps the rectangle:',
  '    for each point p in that cell:',
  '        if p is inside the rectangle: add p to found',
  'return found',
];

/** Bucket the points into a grid; a query only looks in the cells the rectangle overlaps. */
export function solve(points) {
  const trace = createTrace(1500);
  const r = queryRect(points);
  const found = [];
  const checked = new Set();
  const ids = dataIds(points);
  if (!r || !ids.length) return result(trace, { line: 5, points, found, checked, setup: 0, note: r ? 'No points to search.' : 'Points 0 and 1 set the rectangle; there are not enough points.' });
  const g = buildGrid(points, ids);
  const lines = g.lines();
  trace.push({ line: 1, shapes: [...lines, rectShape(r)], pointClass: classes(points, [], []), pointLabel: cornerLabels(points), vars: { cells: g.k * g.k }, note: `${ids.length} points in a ${g.k} × ${g.k} grid.` });
  // Cells overlapping the rectangle (the rectangle may reach past the grid).
  const c0 = r.x1 < g.x0 ? 1 : g.col(r.x0);
  const c1 = r.x0 > g.x0 + g.k * g.cw ? -1 : g.col(r.x1);
  const r0 = r.y1 < g.y0 ? 1 : g.row(r.y0);
  const r1 = r.y0 > g.y0 + g.k * g.ch ? -1 : g.row(r.y1);
  let cells = 0;
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      cells++;
      for (const i of g.cells[row * g.k + col]) {
        checked.add(i);
        if (inside(points[i], r)) found.push(i);
      }
      trace.push({ line: 3, shapes: [...lines, { type: 'rect', cls: 'region', ...g.rect(col, row) }, rectShape(r)], pointClass: classes(points, checked, found), pointLabel: cornerLabels(points), vars: { cells, checked: checked.size, found: found.length }, note: `Cell (${col}, ${row}) holds ${g.cells[row * g.k + col].length} point${g.cells[row * g.k + col].length === 1 ? '' : 's'}.` });
    }
  }
  return result(trace, { line: 5, points, found, checked, setup: g.setup, extra: { 'Cells visited': cells }, shapes: lines, note: `${found.length} points inside; ${checked.size} checked in ${cells} cells.` });
}
