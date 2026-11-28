// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fullRect, splitShapes, searchTree, depthOf } from './common.js';

export const meta = { id: 'kd-tree-inserted', name: 'kd-tree (points inserted one by one)' };

export const pseudocode = [
  'insert(p): start at the root; at a node splitting on axis a, go left if p[a] < node[a], else right',
  '    hang p where the walk falls off the tree; it splits on the other axis from its parent',
  'search(node): measure the distance from q to node; keep it if it is the best so far',
  '    search the child on q\'s side of the split first',
  '    search the other child only if the circle around q (radius = best distance) crosses the split line',
  'return best',
];

/** Build the tree by inserting points in the order given, as in a plain binary search tree. Can end up unbalanced. */
export function solve(points) {
  const trace = createTrace(1500);
  const n = points.length;
  if (n < 2) return { nearest: -1, summary: { 'Distances computed': 0, 'Build steps': 0, 'Tree depth': 0 }, trace: trace.finish({ line: 6, note: n ? 'There are no data points, only the query.' : 'No points.' }) };
  let build = 0;
  let root = null;
  for (let i = 1; i < n; i++) {
    const p = points[i];
    if (!root) {
      root = { i, axis: 'x', rect: fullRect(), points, left: null, right: null };
      continue;
    }
    let nd = root;
    for (;;) {
      build++;
      const v = points[nd.i][nd.axis];
      const goLeft = p[nd.axis] < v;
      const child = goLeft ? nd.left : nd.right;
      if (child) {
        nd = child;
        continue;
      }
      const r = nd.rect;
      const rect = nd.axis === 'x' ? (goLeft ? { ...r, x1: v } : { ...r, x0: v }) : goLeft ? { ...r, y1: v } : { ...r, y0: v };
      const leaf = { i, axis: nd.axis === 'x' ? 'y' : 'x', rect, points, left: null, right: null };
      if (goLeft) nd.left = leaf;
      else nd.right = leaf;
      break;
    }
  }
  const depth = depthOf(root);
  trace.push({ line: 2, shapes: splitShapes(root), vars: { 'build comparisons': build, depth }, note: `Inserted ${n - 1} points in the order given: depth ${depth}, using ${build} comparisons.` });
  const { best, bestD, visited } = searchTree(points, root, trace, { visit: 3, prune: 5 });
  return {
    nearest: best,
    summary: { 'Distances computed': visited, 'Build steps': build, 'Tree depth': depth },
    trace: trace.finish({ line: 6, shapes: [...splitShapes(root, 'muted'), { type: 'circle', x: points[0].x, y: points[0].y, r: bestD, cls: 'query' }], pointClass: { [best]: 'good' }, path: [0, best], vars: { 'distances computed': visited, depth }, note: `Nearest: point ${best}, ${Math.round(bestD)} away, after measuring ${visited} of ${n - 1} points.` }),
  };
}
