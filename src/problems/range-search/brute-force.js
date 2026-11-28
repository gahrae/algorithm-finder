// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { queryRect, inside, dataIds, rectShape, classes, cornerLabels, result } from './common.js';

export const meta = { id: 'brute-force', name: 'Check every point' };

export const pseudocode = [
  'found ← empty',
  'for each point p:',
  '    if p is inside the rectangle: add p to found',
  'return found',
];

/** Test every point against the rectangle. O(n) per query, no setup. */
export function solve(points) {
  const trace = createTrace(1500);
  const r = queryRect(points);
  const found = [];
  const checked = new Set();
  if (!r) return result(trace, { line: 4, points, found, checked, setup: 0, note: 'Points 0 and 1 set the rectangle; there are not enough points.' });
  trace.push({ line: 1, shapes: [rectShape(r)], pointClass: classes(points, [], []), pointLabel: cornerLabels(points), note: 'Points 0 and 1 are opposite corners of the query rectangle.' });
  for (const i of dataIds(points)) {
    checked.add(i);
    const ok = inside(points[i], r);
    if (ok) found.push(i);
    trace.push({ line: 3, shapes: [rectShape(r)], highlight: [i], pointClass: classes(points, checked, found), pointLabel: cornerLabels(points), vars: { checked: checked.size, found: found.length }, note: ok ? `Point ${i} is inside.` : `Point ${i} is outside.` });
  }
  return result(trace, { line: 4, points, found, checked, setup: 0, note: `${found.length} points inside, ${checked.size} checked.` });
}
