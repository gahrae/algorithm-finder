// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dist2, dataIds, bestCircle, result } from './common.js';
import { mergeSort } from '../convex-hull/geom.js';

export const meta = { id: 'x-sweep', name: 'Sort by x, scan outward' };

export const pseudocode = [
  'setup: sort the points by x',
  'binary search for where q falls in that order',
  'repeat, taking the next point on whichever side is nearer to q in x:',
  '    if its x-gap alone is at least bestDist: stop on that side',
  '    otherwise measure it; keep it if it is the closest so far',
  'return best',
];

/** Sort by x once; for a query, walk outward from its x-position and stop when the x-gap alone is too big. */
export function solve(points) {
  const trace = createTrace(1500);
  const q = points[0];
  let best = null;
  let bestD2 = Infinity;
  const computed = new Set();
  const ids = dataIds(points);
  if (!q || !ids.length) return result(trace, { line: 6, points, best, bestD2, computed, setup: 0, note: q ? 'No other points.' : 'No query point.' });
  let setup = 0;
  const order = mergeSort(ids, (i, j) => {
    setup++;
    return points[i].x - points[j].x || i - j;
  });
  let lo = 0;
  let hi = order.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[order[mid]].x < q.x) lo = mid + 1;
    else hi = mid;
  }
  const band = (d2) => (Number.isFinite(d2) ? [{ type: 'rect', cls: 'region', x: q.x - Math.sqrt(d2), y: 0, w: 2 * Math.sqrt(d2), h: 400 }] : []);
  trace.push({ line: 2, shapes: [{ type: 'line', cls: 'split', x1: q.x, y1: 0, x2: q.x, y2: 400 }], highlight: [0], pointLabel: { 0: 'q' }, vars: { 'setup comparisons': setup }, note: `Sorted by x; q falls between positions ${lo - 1} and ${lo}.` });
  let left = lo - 1;
  let right = lo;
  while (left >= 0 || right < order.length) {
    const gapL = left >= 0 ? q.x - points[order[left]].x : Infinity;
    const gapR = right < order.length ? points[order[right]].x - q.x : Infinity;
    const fromLeft = gapL <= gapR;
    const gap = fromLeft ? gapL : gapR;
    if (gap * gap >= bestD2) {
      trace.push({ line: 4, shapes: band(bestD2), highlight: [0], pointClass: { ...Object.fromEntries([...computed].map((i) => [i, 'accent'])), [best]: 'good' }, pointLabel: { 0: 'q' }, vars: { 'distance computations': computed.size }, note: 'Every remaining point is farther away in x alone than the best point: stop.' });
      break;
    }
    const i = order[fromLeft ? left-- : right++];
    const d2 = dist2(q, points[i]);
    computed.add(i);
    if (d2 < bestD2 || (d2 === bestD2 && i < best)) {
      best = i;
      bestD2 = d2;
    }
    trace.push({ line: 5, shapes: [...band(bestD2), ...bestCircle(q, bestD2)], candidate: [0, i], highlight: [0, i], pointClass: { ...Object.fromEntries([...computed].map((k) => [k, 'accent'])), [best]: 'good' }, pointLabel: { 0: 'q' }, vars: { 'distance computations': computed.size, best }, note: `Point ${i} is ${Math.round(gap)} away in x; measure it.` });
  }
  return result(trace, { line: 6, points, best, bestD2, computed, setup, note: `Closest is point ${best}, after ${computed.size} distance computations.` });
}
