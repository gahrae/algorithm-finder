// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, byXY, dist2, samePoint, coords } from './geom.js';

export const meta = { id: 'gift-wrapping', name: 'Gift wrapping (Jarvis march)' };

export const pseudocode = [
  'p ← the leftmost point; hull ← empty',
  'repeat:',
  '    add p to hull',
  '    q ← any point at a different place from p',
  '    for each point r:',
  '        if r is clockwise of p→q, or on that line but farther: q ← r',
  '    p ← q',
  'until p is back at the start',
  'return hull',
];

/** Wrap a string around the points: from each corner, find the next by checking every point. O(nh). */
export function solve(points) {
  const n = points.length;
  const c = makeCounter();
  const trace = createTrace(1500);
  const hull = [];
  const done = (note) => ({
    hull,
    summary: { 'Hull corners': hull.length, 'Orientation tests': c.tests },
    trace: trace.finish({ line: 9, shapes: hull.length >= 3 ? [{ type: 'polygon', cls: 'hull', pts: coords(points, hull) }] : [], path: hull.length === 2 ? hull : undefined, pointClass: Object.fromEntries(hull.map((i) => [i, 'good'])), vars: { h: hull.length, tests: c.tests }, note }),
  });
  if (n === 0) return done('No points, so the hull is empty.');

  const start = byXY(points)[0];
  let p = start;
  trace.push({ line: 1, highlight: [p], note: `Point ${p} is the leftmost, so it must be a corner.` });
  for (let guard = 0; guard <= n; guard++) {
    hull.push(p);
    trace.push({ line: 3, path: [...hull], highlight: [p], pointClass: cls(hull), note: `Corner ${hull.length}: point ${p}.` });
    let q = -1;
    for (let r = 0; r < n; r++) if (!samePoint(points[r], points[p])) { q = r; break; }
    if (q === -1) break; // every point is at the same place
    trace.push({ line: 4, path: [...hull], candidate: [p, q], highlight: [q], pointClass: cls(hull), note: `Start with point ${q} as the candidate.` });
    for (let r = 0; r < n; r++) {
      if (r === q || samePoint(points[r], points[p])) continue;
      const o = c.orient(points[p], points[q], points[r]);
      if (o < 0 || (o === 0 && dist2(points[p], points[r]) > dist2(points[p], points[q]))) {
        q = r;
        trace.push({ line: 6, path: [...hull], candidate: [p, q], highlight: [q], pointClass: cls(hull), vars: { tests: c.tests }, note: o < 0 ? `Point ${r} is clockwise of the candidate edge, so it becomes the candidate.` : `Point ${r} is on the same line but farther, so it becomes the candidate.` });
      }
    }
    trace.push({ line: 7, path: [...hull, q], highlight: [q], pointClass: cls(hull), vars: { tests: c.tests }, note: `No point is clockwise of ${p}→${q}, so ${q} is the next corner.` });
    p = q;
    if (samePoint(points[p], points[start])) break;
  }
  return done(`Back at the start. ${hull.length} corners, ${c.tests} orientation tests.`);
}

const cls = (hull) => Object.fromEntries(hull.map((i) => [i, 'good']));
