// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { boxPolygon, clipByBisector, cellShapes } from './cells.js';

export const meta = { id: 'half-plane', name: 'Cut each cell by every bisector' };

export const pseudocode = [
  'for each site s:',
  '    cell ← the whole drawing area',
  '    for each other site t:',
  '        cut away the part of the cell nearer to t than to s (beyond the bisector of s and t)',
  '    the cell of s is what remains',
];

/** Each cell is the area nearer to its site than to every other site: intersect n − 1 half-planes per site. O(n²) cuts. */
export function solve(points) {
  const trace = createTrace(1500);
  const n = points.length;
  const cells = [];
  let clips = 0;
  for (let s = 0; s < n; s++) {
    let cell = boxPolygon();
    for (let t = 0; t < n; t++) {
      if (t === s) continue;
      clips++;
      cell = clipByBisector(cell, points[s], points[t]);
    }
    cells.push(cell);
    trace.push({ line: 5, shapes: [...cellShapes(cells.slice(0, s)), ...cellShapes([cell], 'hot')], highlight: [s], vars: { site: s, cuts: clips }, note: `Site ${s}: ${n - 1} bisector cuts leave a ${cell.length}-sided cell.` });
  }
  return {
    cells,
    summary: { Clips: clips },
    trace: trace.finish({ line: 5, shapes: cellShapes(cells), vars: { cuts: clips }, note: n ? `${n} cells after ${clips} bisector cuts.` : 'No sites.' }),
  };
}
