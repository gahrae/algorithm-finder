// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dist } from './common.js';

export const meta = { id: 'brute-force', name: 'Brute force (check every point)' };

export const pseudocode = [
  'best ← none',
  'for each data point p: if distance(q, p) < distance(q, best): best ← p',
  'return best',
];

/** No preparation; every query measures the distance to all n points. */
export function solve(points) {
  const trace = createTrace(1500);
  const n = points.length;
  if (n < 2) return { nearest: -1, summary: { 'Distances computed': 0, 'Build steps': 0, 'Tree depth': 0 }, trace: trace.finish({ line: 3, note: n ? 'There are no data points, only the query.' : 'No points.' }) };
  const q = points[0];
  let best = -1;
  let bestD = Infinity;
  let count = 0;
  for (let i = 1; i < n; i++) {
    count++;
    const d = dist(q, points[i]);
    const better = d < bestD;
    if (better) {
      bestD = d;
      best = i;
    }
    const pointClass = {};
    for (let j = 1; j < i; j++) pointClass[j] = 'muted';
    pointClass[best] = 'good';
    if (!better) pointClass[i] = 'hot';
    trace.push({ line: 2, pointClass, candidate: [0, i], shapes: [{ type: 'circle', x: q.x, y: q.y, r: bestD, cls: 'query' }], vars: { 'distances computed': count, 'best so far': `point ${best}` }, note: `Point ${i} is ${Math.round(d)} away${better ? ', the best so far' : ''}.` });
  }
  return {
    nearest: best,
    summary: { 'Distances computed': count, 'Build steps': 0, 'Tree depth': 0 },
    trace: trace.finish({ line: 3, pointClass: { [best]: 'good' }, path: [0, best], shapes: [{ type: 'circle', x: q.x, y: q.y, r: bestD, cls: 'query' }], vars: { 'distances computed': count }, note: `Nearest: point ${best}, ${Math.round(bestD)} away, after measuring all ${count} points.` }),
  };
}
