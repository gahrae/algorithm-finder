// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { segmentsOf, intersects, segShapes, segLabels } from './segments.js';

export const meta = { id: 'brute-force', name: 'Test every pair' };

export const pseudocode = [
  'found ← empty',
  'for each pair of segments s, t:',
  '    if s and t intersect: add (s, t) to found',
  'return found',
];

/** Test all n(n−1)/2 pairs of segments. Reports every intersecting pair. */
export function solve(points) {
  const segs = segmentsOf(points);
  const trace = createTrace(1500);
  const pairs = [];
  let tests = 0;
  const labels = segLabels(segs);
  const hit = {};
  trace.push({ line: 1, shapes: segShapes(segs, Object.fromEntries(segs.map((s) => [s.id, 'accent']))), hideIndexLabels: true, pointLabel: labels, note: `${segs.length} segments, so ${(segs.length * (segs.length - 1)) / 2} pairs to test.` });
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      tests++;
      const yes = intersects(segs[i], segs[j]);
      if (yes) {
        pairs.push([i, j]);
        hit[i] = 'bad';
        hit[j] = 'bad';
      }
      trace.push({ line: 3, shapes: segShapes(segs, { ...hit, [i]: 'hot', [j]: 'hot' }), hideIndexLabels: true, pointLabel: labels, vars: { tests, found: pairs.length }, note: yes ? `s${i} and s${j} intersect.` : `s${i} and s${j} do not meet.` });
    }
  }
  return {
    pairs,
    mode: 'all',
    summary: { 'Intersecting pairs': pairs.length, 'Pair tests': tests, 'Order comparisons': 0 },
    trace: trace.finish({ line: 4, shapes: segShapes(segs, { ...Object.fromEntries(segs.map((s) => [s.id, 'accent'])), ...hit }), hideIndexLabels: true, pointLabel: labels, vars: { tests, found: pairs.length }, note: `${pairs.length} intersecting pair${pairs.length === 1 ? '' : 's'} after ${tests} tests.` }),
  };
}
