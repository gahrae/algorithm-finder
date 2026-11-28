// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fullRect, splitShapes, searchTree, depthOf } from './common.js';

export const meta = { id: 'kd-tree', name: 'kd-tree (median splits)' };

export const pseudocode = [
  'build(points, depth): axis ← x on even depths, y on odd; sort the points on that axis',
  '    the median point becomes the node; build the left half and the right half one level deeper',
  'search(node): measure the distance from q to node; keep it if it is the best so far',
  '    search the child on q\'s side of the split first',
  '    search the other child only if the circle around q (radius = best distance) crosses the split line',
  'return best',
];

/** A balanced kd-tree built from medians; a nearest-neighbour query visits O(log n) nodes on average for random points. */
export function solve(points) {
  const trace = createTrace(1500);
  const n = points.length;
  if (n < 2) return { nearest: -1, summary: { 'Distances computed': 0, 'Build steps': 0, 'Tree depth': 0 }, trace: trace.finish({ line: 6, note: n ? 'There are no data points, only the query.' : 'No points.' }) };
  let build = 0;
  // Merge sort that counts comparisons, so the build cost is the same in every browser.
  const sortBy = (ids, axis) => {
    if (ids.length < 2) return ids;
    const mid = ids.length >> 1;
    const l = sortBy(ids.slice(0, mid), axis);
    const r = sortBy(ids.slice(mid), axis);
    const out = [];
    let i = 0;
    let j = 0;
    while (i < l.length && j < r.length) {
      build++;
      out.push(points[r[j]][axis] < points[l[i]][axis] ? r[j++] : l[i++]);
    }
    return out.concat(l.slice(i), r.slice(j));
  };
  const make = (ids, depth, rect) => {
    if (!ids.length) return null;
    const axis = depth % 2 === 0 ? 'x' : 'y';
    const sorted = sortBy(ids, axis);
    const m = sorted.length >> 1;
    const nd = { i: sorted[m], axis, rect, points };
    const v = points[nd.i][axis];
    nd.left = make(sorted.slice(0, m), depth + 1, axis === 'x' ? { ...rect, x1: v } : { ...rect, y1: v });
    nd.right = make(sorted.slice(m + 1), depth + 1, axis === 'x' ? { ...rect, x0: v } : { ...rect, y0: v });
    return nd;
  };
  const root = make(Array.from({ length: n - 1 }, (_, k) => k + 1), 0, fullRect());
  const depth = depthOf(root);
  trace.push({ line: 2, shapes: splitShapes(root), vars: { 'build comparisons': build, depth }, note: `Built from medians: ${n - 1} points, depth ${depth}, using ${build} comparisons while sorting.` });
  const { best, bestD, visited } = searchTree(points, root, trace, { visit: 3, prune: 5 });
  return {
    nearest: best,
    summary: { 'Distances computed': visited, 'Build steps': build, 'Tree depth': depth },
    trace: trace.finish({ line: 6, shapes: [...splitShapes(root, 'muted'), { type: 'circle', x: points[0].x, y: points[0].y, r: bestD, cls: 'query' }], pointClass: { [best]: 'good' }, path: [0, best], vars: { 'distances computed': visited, depth }, note: `Nearest: point ${best}, ${Math.round(bestD)} away, after measuring ${visited} of ${n - 1} points.` }),
  };
}
