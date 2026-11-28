// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { queryRect, inside, dataIds, rectShape, classes, cornerLabels, result } from './common.js';
import { mergeSort } from '../convex-hull/geom.js';

export const meta = { id: 'x-sorted', name: 'Sort by x, binary search' };

export const pseudocode = [
  'setup: sort the points by x',
  "binary search for the first point with x ≥ the rectangle's left side",
  "for each point from there while x ≤ the rectangle's right side:",
  '    if its y is within the rectangle: add it to found',
  'return found',
];

/** Sort by x once; a query binary-searches to the rectangle's left edge and scans the x-slab, checking y. */
export function solve(points) {
  const trace = createTrace(1500);
  const r = queryRect(points);
  const found = [];
  const checked = new Set();
  const ids = dataIds(points);
  if (!r || !ids.length) return result(trace, { line: 5, points, found, checked, setup: 0, note: r ? 'No points to search.' : 'Points 0 and 1 set the rectangle; there are not enough points.' });
  let setup = 0;
  const order = mergeSort(ids, (i, j) => {
    setup++;
    return points[i].x - points[j].x || i - j;
  });
  let lo = 0;
  let hi = order.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[order[mid]].x < r.x0) lo = mid + 1;
    else hi = mid;
  }
  const slab = { type: 'rect', cls: 'region', x: r.x0, y: 0, w: r.x1 - r.x0, h: 400 };
  trace.push({ line: 2, shapes: [slab, rectShape(r)], pointClass: classes(points, [], []), pointLabel: cornerLabels(points), vars: { 'setup comparisons': setup, start: lo }, note: `Sorted by x; the slab starts at position ${lo}.` });
  for (let k = lo; k < order.length && points[order[k]].x <= r.x1; k++) {
    const i = order[k];
    checked.add(i);
    const ok = inside(points[i], r);
    if (ok) found.push(i);
    trace.push({ line: 4, shapes: [slab, rectShape(r)], highlight: [i], pointClass: classes(points, checked, found), pointLabel: cornerLabels(points), vars: { checked: checked.size, found: found.length }, note: `Point ${i} is in the x-slab and ${ok ? 'inside' : 'outside'} in y.` });
  }
  return result(trace, { line: 5, points, found, checked, setup, note: `${found.length} points inside; ${checked.size} checked in the x-slab.` });
}
