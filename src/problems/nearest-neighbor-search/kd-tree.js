// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dist2, dataIds, bestCircle, result } from './common.js';
import { buildKd, splitShape, allSplits, viewBox } from './spatial.js';

export const meta = { id: 'kd-tree', name: '2-d tree (k-d tree)' };

export const pseudocode = [
  'setup: build a 2-d tree, splitting at the median, alternating x and y',
  'Search(node):',
  '    if node is empty: return',
  '    measure the point at this node; keep it if it is the closest so far',
  '    Search(the child on the same side of the split as q)',
  '    if the split line is nearer to q than the best point: Search(the other child)',
  'Search(root); return best',
];

/** Build a 2-d tree, then descend toward the query and only back up into a branch if it could hold something closer. */
export function solve(points) {
  const trace = createTrace(1500);
  const q = points[0];
  let best = null;
  let bestD2 = Infinity;
  const computed = new Set();
  const ids = dataIds(points);
  if (!q || !ids.length) return result(trace, { line: 7, points, best, bestD2, computed, setup: 0, note: q ? 'No other points.' : 'No query point.' });
  const { root, setup } = buildKd(points, ids, viewBox(points, points.map((_, i) => i)));
  const splits = allSplits(points, root);
  trace.push({ line: 1, shapes: splits, highlight: [0], pointLabel: { 0: 'q' }, vars: { 'setup comparisons': setup }, note: `Built a 2-d tree over ${ids.length} points.` });
  const cls = () => ({ ...Object.fromEntries([...computed].map((i) => [i, 'accent'])), ...(best !== null ? { [best]: 'good' } : {}) });
  const search = (node) => {
    if (!node) return;
    const p = points[node.i];
    const d2 = dist2(q, p);
    computed.add(node.i);
    if (d2 < bestD2 || (d2 === bestD2 && node.i < best)) {
      best = node.i;
      bestD2 = d2;
    }
    trace.push({ line: 4, shapes: [...splits, { type: 'rect', cls: 'region', ...node.box }, splitShape(points, node, 'hot'), ...bestCircle(q, bestD2)], highlight: [0, node.i], pointClass: cls(), pointLabel: { 0: 'q' }, vars: { 'distance computations': computed.size, best }, note: `Visit point ${node.i} (splits on ${node.axis}).` });
    const diff = q[node.axis] - p[node.axis];
    const [near, far] = diff < 0 ? [node.left, node.right] : [node.right, node.left];
    search(near);
    if (far && diff * diff < bestD2) {
      trace.push({ line: 6, shapes: [...splits, { type: 'rect', cls: 'region', ...far.box }, splitShape(points, node, 'hot'), ...bestCircle(q, bestD2)], highlight: [0], pointClass: cls(), pointLabel: { 0: 'q' }, vars: { 'distance computations': computed.size, best }, note: `The circle crosses the split at point ${node.i}: the other side must be searched too.` });
      search(far);
    }
  };
  search(root);
  return result(trace, { line: 7, points, best, bestD2, computed, setup, shapes: splits, note: `Closest is point ${best}, after ${computed.size} distance computations.` });
}
