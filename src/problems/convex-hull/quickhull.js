// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, byXY, samePoint, coords } from './geom.js';

export const meta = { id: 'quickhull', name: 'Quickhull' };

export const pseudocode = [
  'a ← the leftmost point; b ← the rightmost point',
  'split the other points into those below line ab and those above it',
  'return a, Build(a, b, below), b, Build(b, a, above)',
  'Build(p, q, S):  (S = points outside edge p→q)',
  '    if S is empty: return nothing',
  '    c ← the point of S farthest from line pq',
  '    drop the points of S inside triangle p, c, q',
  '    return Build(p, c, points outside p→c), c, Build(c, q, points outside c→q)',
];

/** Divide and conquer like quicksort: the point farthest from an edge is a corner; points inside the new triangle are discarded. */
export function solve(points) {
  const n = points.length;
  const c = makeCounter();
  const trace = createTrace(1500);
  let hull = [];
  const done = (note) => ({
    hull,
    summary: { 'Hull corners': hull.length, 'Orientation tests': c.tests },
    trace: trace.finish({ line: 3, shapes: hull.length >= 3 ? [{ type: 'polygon', cls: 'hull', pts: coords(points, hull) }] : [], path: hull.length === 2 ? hull : undefined, pointClass: Object.fromEntries(hull.map((i) => [i, 'good'])), vars: { h: hull.length, tests: c.tests }, note }),
  });
  if (n === 0) return done('No points, so the hull is empty.');

  const sorted = byXY(points);
  const a = sorted[0];
  const b = sorted[n - 1];
  trace.push({ line: 1, highlight: [a, b], candidate: [a, b], note: `Points ${a} (leftmost) and ${b} (rightmost) are corners.` });
  if (samePoint(points[a], points[b])) {
    hull = [a];
    return done('Every point is at the same place.');
  }
  const below = [];
  const above = [];
  for (let i = 0; i < n; i++) {
    if (i === a || i === b) continue;
    const o = c.orient(points[a], points[b], points[i]);
    if (o < 0) below.push({ i, d: -o });
    else if (o > 0) above.push({ i, d: o });
  }
  const discarded = new Set();
  trace.push({ line: 2, candidate: [a, b], highlight: [a, b], pointClass: { ...mark(below, 'accent'), ...mark(above, 'hot') }, vars: { below: below.length, above: above.length, tests: c.tests }, note: `${below.length} points below line ${a}-${b}, ${above.length} above. Points on the line are not corners.` });

  const corners = new Set([a, b]);
  const build = (p, q, S) => {
    if (!S.length) {
      trace.push({ line: 5, candidate: [p, q], highlight: [p, q], pointClass: state(corners, discarded), vars: { tests: c.tests }, note: `Nothing outside ${p}→${q}: it is a hull edge.` });
      return [];
    }
    let best = S[0];
    for (const s of S) if (s.d > best.d) best = s;
    const m = best.i;
    corners.add(m);
    trace.push({ line: 6, candidates: [[p, m], [m, q]], candidate: [p, q], highlight: [m], pointClass: state(corners, discarded), vars: { outside: S.length, tests: c.tests }, note: `Point ${m} is farthest from ${p}-${q}, so it is a corner.` });
    const left = [];
    const right = [];
    for (const s of S) {
      if (s.i === m) continue;
      const o1 = c.orient(points[p], points[m], points[s.i]);
      if (o1 < 0) {
        left.push({ i: s.i, d: -o1 });
        continue;
      }
      const o2 = c.orient(points[m], points[q], points[s.i]);
      if (o2 < 0) right.push({ i: s.i, d: -o2 });
      else discarded.add(s.i);
    }
    trace.push({ line: 7, shapes: [{ type: 'polygon', cls: 'region', pts: coords(points, [p, m, q]) }], highlight: [m], pointClass: state(corners, discarded), vars: { dropped: S.length - 1 - left.length - right.length, tests: c.tests }, note: `${S.length - 1 - left.length - right.length} points inside triangle ${p}, ${m}, ${q} are dropped.` });
    return [...build(p, m, left), m, ...build(m, q, right)];
  };
  hull = [a, ...build(a, b, below), b, ...build(b, a, above)];
  return done(`Done. ${hull.length} corners, ${c.tests} orientation tests.`);
}

const mark = (S, cls) => Object.fromEntries(S.map((s) => [s.i, cls]));
const state = (corners, discarded) => ({ ...Object.fromEntries([...discarded].map((i) => [i, 'muted'])), ...Object.fromEntries([...corners].map((i) => [i, 'good'])) });
