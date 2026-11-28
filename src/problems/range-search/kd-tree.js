// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { queryRect, inside, dataIds, rectShape, classes, cornerLabels, result } from './common.js';
import { buildKd, splitShape, allSplits, viewBox } from '../nearest-neighbor-search/spatial.js';

export const meta = { id: 'kd-tree', name: '2-d tree (k-d tree)' };

export const pseudocode = [
  'setup: build a 2-d tree, splitting at the median, alternating x and y',
  'Search(node):',
  '    if node is empty: return',
  '    if the point at this node is inside the rectangle: add it to found',
  '    if the rectangle reaches the low side of the split: Search(low child)',
  '    if the rectangle reaches the high side of the split: Search(high child)',
  'Search(root); return found',
];

/** Build a 2-d tree; a query only enters the subtrees whose side of each split the rectangle reaches. */
export function solve(points) {
  const trace = createTrace(1500);
  const r = queryRect(points);
  const found = [];
  const checked = new Set();
  const ids = dataIds(points);
  if (!r || !ids.length) return result(trace, { line: 7, points, found, checked, setup: 0, note: r ? 'No points to search.' : 'Points 0 and 1 set the rectangle; there are not enough points.' });
  const { root, setup } = buildKd(points, ids, viewBox(points, points.map((_, i) => i)));
  const splits = allSplits(points, root);
  trace.push({ line: 1, shapes: [...splits, rectShape(r)], pointClass: classes(points, [], []), pointLabel: cornerLabels(points), vars: { 'setup comparisons': setup }, note: `Built a 2-d tree over ${ids.length} points.` });
  let nodes = 0;
  const search = (node) => {
    if (!node) return;
    nodes++;
    const p = points[node.i];
    checked.add(node.i);
    const ok = inside(p, r);
    if (ok) found.push(node.i);
    trace.push({ line: 4, shapes: [...splits, { type: 'rect', cls: 'region', ...node.box }, splitShape(points, node, 'hot'), rectShape(r)], highlight: [node.i], pointClass: classes(points, checked, found), pointLabel: cornerLabels(points), vars: { nodes, found: found.length }, note: `Point ${node.i} is ${ok ? 'inside' : 'outside'}; it splits on ${node.axis}.` });
    const lo = node.axis === 'x' ? r.x0 : r.y0;
    const hi = node.axis === 'x' ? r.x1 : r.y1;
    const v = p[node.axis];
    if (lo <= v) search(node.left);
    if (hi >= v) search(node.right);
  };
  search(root);
  return result(trace, { line: 7, points, found, checked, setup, shapes: splits, note: `${found.length} points inside; ${nodes} tree nodes visited.` });
}
