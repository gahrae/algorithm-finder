// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { mergeSort } from '../convex-hull/geom.js';
import { segmentsOf, intersects, segShapes, segLabels, sortPairs } from './segments.js';

export const meta = { id: 'sweep-and-prune', name: 'Sweep and prune (x-overlap filter)' };

export const pseudocode = [
  'sort the segments by their left end x',
  'active ← empty',
  'for each segment s in that order:',
  '    remove from active every segment that ends left of s',
  '    for each t in active: if s and t intersect, add (t, s) to found',
  '    add s to active',
  'return found',
];

/** Sweep left to right; only test pairs whose x-ranges overlap. Reports every intersecting pair. */
export function solve(points) {
  const segs = segmentsOf(points);
  const trace = createTrace(1500);
  let comparisons = 0;
  let tests = 0;
  const found = [];
  const labels = segLabels(segs);
  const hit = {};
  const order = mergeSort(segs, (a, b) => {
    comparisons++;
    return a.p.x - b.p.x || a.id - b.id;
  });
  trace.push({ line: 1, shapes: segShapes(segs), hideIndexLabels: true, pointLabel: labels, vars: { comparisons }, note: 'Sort by left end; then sweep a vertical line left to right.' });
  let active = [];
  for (const s of order) {
    const before = active.length;
    active = active.filter((t) => t.q.x >= s.p.x);
    const sweep = { type: 'line', cls: 'query', x1: s.p.x, y1: 0, x2: s.p.x, y2: 400 };
    const cls = () => ({ ...Object.fromEntries(active.map((t) => [t.id, 'good'])), ...hit, [s.id]: 'hot' });
    if (active.length < before) trace.push({ line: 4, shapes: [sweep, ...segShapes(segs, cls())], hideIndexLabels: true, pointLabel: labels, vars: { active: active.length, tests }, note: `${before - active.length} segment${before - active.length === 1 ? '' : 's'} ended before s${s.id} starts.` });
    for (const t of active) {
      tests++;
      if (intersects(s, t)) {
        found.push([t.id, s.id]);
        hit[t.id] = 'bad';
        hit[s.id] = 'bad';
      }
    }
    trace.push({ line: 5, shapes: [sweep, ...segShapes(segs, cls())], hideIndexLabels: true, pointLabel: labels, vars: { active: active.length, tests, found: found.length }, note: active.length ? `s${s.id} overlaps ${active.length} active segment${active.length === 1 ? '' : 's'} in x: test ${active.length === 1 ? 'it' : 'each'}.` : `s${s.id} overlaps no active segment in x: nothing to test.` });
    active.push(s);
  }
  const pairs = sortPairs(found);
  return {
    pairs,
    mode: 'all',
    summary: { 'Intersecting pairs': pairs.length, 'Pair tests': tests, 'Order comparisons': comparisons },
    trace: trace.finish({ line: 7, shapes: segShapes(segs, { ...Object.fromEntries(segs.map((s) => [s.id, 'accent'])), ...hit }), hideIndexLabels: true, pointLabel: labels, vars: { tests, found: pairs.length }, note: `${pairs.length} intersecting pair${pairs.length === 1 ? '' : 's'} after ${tests} tests.` }),
  };
}
