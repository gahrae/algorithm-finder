// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { boxPolygon, clipByBisector, cellShapes } from './cells.js';
import { delaunay } from '../triangulation/bowyer-watson.js';
import { samePoint } from '../convex-hull/geom.js';

export const meta = { id: 'delaunay-dual', name: 'From the Delaunay triangulation' };

export const pseudocode = [
  'build the Delaunay triangulation of the sites (Bowyer–Watson)',
  'for each site s:',
  '    cell ← the whole drawing area',
  '    for each Delaunay neighbour t of s: cut by the bisector of s and t',
  'return the cells',
];

/** Two sites share a cell edge only if they are joined in the Delaunay triangulation, so each cell needs only its neighbours' bisectors. */
export function solve(points) {
  const trace = createTrace(1500);
  const n = points.length;
  const { tris, tests } = delaunay(points);
  const nb = Array.from({ length: n }, () => new Set());
  for (const t of tris) for (let k = 0; k < 3; k++) nb[t[k]].add(t[(k + 1) % 3]).add(t[(k + 2) % 3]);
  // With no triangles (fewer than three sites, or all on a line), neighbours along the line are enough.
  // Repeated sites take the neighbours of their first copy.
  const first = points.map((p) => points.findIndex((q) => samePoint(p, q)));
  if (!tris.length && n > 1) {
    const order = points.map((_, i) => i).filter((i) => first[i] === i).sort((i, j) => points[i].x - points[j].x || points[i].y - points[j].y);
    for (let k = 0; k + 1 < order.length; k++) {
      nb[order[k]].add(order[k + 1]);
      nb[order[k + 1]].add(order[k]);
    }
  }
  const seen = new Set();
  const edges = [];
  for (const t of tris) {
    for (let k = 0; k < 3; k++) {
      const [a, b] = [t[k], t[(k + 1) % 3]].sort((u, v) => u - v);
      if (!seen.has(`${a},${b}`)) {
        seen.add(`${a},${b}`);
        edges.push([a, b]);
      }
    }
  }
  trace.push({ line: 1, edges, vars: { triangles: tris.length, 'in-circle tests': tests }, note: `Delaunay triangulation: ${tris.length} triangles after ${tests} in-circle tests.` });
  const cells = [];
  let clips = 0;
  for (let s = 0; s < n; s++) {
    let cell = boxPolygon();
    for (const t of nb[first[s]]) {
      clips++;
      cell = clipByBisector(cell, points[s], points[t]);
    }
    cells.push(cell);
    trace.push({ line: 4, edges, shapes: [...cellShapes(cells.slice(0, s)), ...cellShapes([cell], 'hot')], highlight: [s], vars: { site: s, neighbours: nb[first[s]].size, cuts: clips }, note: `Site ${s} has ${nb[first[s]].size} Delaunay neighbour${nb[first[s]].size === 1 ? '' : 's'}: ${nb[first[s]].size} cuts.` });
  }
  return {
    cells,
    summary: { Clips: clips, 'In-circle tests': tests },
    trace: trace.finish({ line: 5, edges, shapes: cellShapes(cells), vars: { cuts: clips, 'in-circle tests': tests }, note: n ? `${n} cells after ${clips} cuts (and ${tests} in-circle tests for the triangulation).` : 'No sites.' }),
  };
}
