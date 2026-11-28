// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dist2, dataIds, bestCircle, result } from './common.js';
import { buildGrid, rectDist2 } from './spatial.js';

export const meta = { id: 'grid', name: 'Uniform grid buckets' };

export const pseudocode = [
  'setup: drop every point into a square grid of cells (about 2 points per cell)',
  'start at the cell nearest q; ring ← 0',
  'repeat:',
  '    measure every point in the cells of this ring; keep the closest',
  '    ring ← ring + 1',
  'until no unvisited cell is nearer to q than the best point',
  'return best',
];

/** Bucket the points into a grid, then search outward ring by ring from the query's cell. */
export function solve(points) {
  const trace = createTrace(1500);
  const q = points[0];
  let best = null;
  let bestD2 = Infinity;
  const computed = new Set();
  const ids = dataIds(points);
  if (!q || !ids.length) return result(trace, { line: 7, points, best, bestD2, computed, setup: 0, note: q ? 'No other points.' : 'No query point.' });
  const g = buildGrid(points, ids);
  const lines = g.lines();
  trace.push({ line: 1, shapes: lines, highlight: [0], pointLabel: { 0: 'q' }, vars: { cells: g.k * g.k }, note: `${ids.length} points in a ${g.k} × ${g.k} grid.` });
  const qc = g.col(q.x);
  const qr = g.row(q.y);
  let cellsVisited = 0;
  const visited = new Set();
  for (let ring = 0; ring < g.k; ring++) {
    const shell = [];
    for (let r = qr - ring; r <= qr + ring; r++) for (let c = qc - ring; c <= qc + ring; c++) if (r >= 0 && c >= 0 && r < g.k && c < g.k && Math.max(Math.abs(r - qr), Math.abs(c - qc)) === ring) shell.push([c, r]);
    for (const [c, r] of shell) {
      cellsVisited++;
      visited.add(r * g.k + c);
      for (const i of g.cells[r * g.k + c]) {
        const d2 = dist2(q, points[i]);
        computed.add(i);
        if (d2 < bestD2 || (d2 === bestD2 && i < best)) {
          best = i;
          bestD2 = d2;
        }
      }
    }
    trace.push({ line: 4, shapes: [...lines, ...shell.map(([c, r]) => ({ type: 'rect', cls: 'region', ...g.rect(c, r) })), ...bestCircle(q, bestD2)], highlight: [0], pointClass: { ...Object.fromEntries([...computed].map((i) => [i, 'accent'])), ...(best !== null ? { [best]: 'good' } : {}) }, pointLabel: { 0: 'q' }, vars: { ring, 'cells visited': cellsVisited, 'distance computations': computed.size }, note: `Ring ${ring}: ${shell.length} cell${shell.length === 1 ? '' : 's'}.${best !== null ? ` Best so far: point ${best}.` : ''}` });
    // Stop once every cell not yet visited is at least as far as the best point.
    let nearestLeft = Infinity;
    for (let r = 0; r < g.k; r++) for (let c = 0; c < g.k; c++) if (!visited.has(r * g.k + c)) nearestLeft = Math.min(nearestLeft, rectDist2(q, g.rect(c, r)));
    if (nearestLeft >= bestD2) break;
  }
  return result(trace, { line: 7, points, best, bestD2, computed, setup: g.setup, shapes: lines, note: `Closest is point ${best}: ${computed.size} distance computations in ${cellsVisited} cells.` });
}
