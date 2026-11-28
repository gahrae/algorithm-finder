// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dist2, dataIds, bestCircle, result } from './common.js';

export const meta = { id: 'brute-force', name: 'Linear scan (brute force)' };

export const pseudocode = [
  'best ← none; bestDist ← ∞',
  'for each point p other than q:',
  '    if distance(q, p) < bestDist: best ← p; bestDist ← distance(q, p)',
  'return best',
];

/** Measure the distance to every point and keep the closest. O(n) per query, no setup. */
export function solve(points) {
  const trace = createTrace(1500);
  const q = points[0];
  let best = null;
  let bestD2 = Infinity;
  const computed = new Set();
  if (!q) return result(trace, { line: 4, points, best, bestD2, computed, setup: 0, note: 'No query point.' });
  trace.push({ line: 1, highlight: [0], pointLabel: { 0: 'q' }, note: 'Point 0 is the query q.' });
  for (const i of dataIds(points)) {
    const d2 = dist2(q, points[i]);
    computed.add(i);
    const better = d2 < bestD2;
    if (better) {
      best = i;
      bestD2 = d2;
    }
    trace.push({ line: 3, shapes: bestCircle(q, bestD2), candidate: [0, i], highlight: [0, i], pointClass: { [best]: 'good' }, pointLabel: { 0: 'q' }, vars: { checked: computed.size, best }, note: better ? `Point ${i} is the closest so far.` : `Point ${i} is no closer.` });
  }
  return result(trace, { line: 4, points, best, bestD2, computed, setup: 0, note: best === null ? 'No other points.' : `Closest is point ${best}, after ${computed.size} distance computations.` });
}
