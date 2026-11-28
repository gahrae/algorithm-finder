// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { segmentDistance } from '../polygon-partitioning/polygon.js';
import { TOLERANCE, draw, result } from './common.js';

export const meta = { id: 'rdp', name: 'Ramer–Douglas–Peucker' };

export const pseudocode = [
  'keep point 0 and the point f farthest from it; this splits the polygon into two chains',
  'simplify(chain from a to b):',
  '    find the point m between a and b farthest from segment a–b',
  '    if its distance ≤ ε: drop every point between a and b',
  '    else: keep m; simplify(a to m); simplify(m to b)',
  'return the kept points in order',
];

/** Indices kept by RDP on the closed polygon, with tolerance eps. */
export function rdpKeep(pts, eps = TOLERANCE, trace = null, stats = { distances: 0 }) {
  const n = pts.length;
  if (n <= 3) return pts.map((_, i) => i);
  // Point 0 and the point farthest from it split the closed polygon into two chains.
  let f = 1;
  for (let i = 1; i < n; i++) if (Math.hypot(pts[i].x - pts[0].x, pts[i].y - pts[0].y) > Math.hypot(pts[f].x - pts[0].x, pts[f].y - pts[0].y)) f = i;
  const keep = new Uint8Array(n);
  keep[0] = keep[f] = 1;
  const at = (k) => k % n; // chain positions run 0..n, where n is point 0 again
  const current = () => [...keep].flatMap((v, i) => (v ? [i] : []));
  trace?.push({ line: 1, ...draw(pts, current(), { hot: [0, f] }), vars: { f }, note: `Keep point 0 and point ${f}, the one farthest from it.` });
  const stack = [[f, n], [0, f]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    let m = -1;
    let dmax = -1;
    for (let k = a + 1; k < b; k++) {
      stats.distances++;
      const d = segmentDistance(pts[at(k)], pts[at(a)], pts[at(b)]);
      if (d > dmax) {
        dmax = d;
        m = k;
      }
    }
    const seg = [pts[at(a)], pts[at(b)]];
    if (dmax <= eps) {
      trace?.push({ line: 4, ...draw(pts, current(), { candidate: seg, hot: [at(m)] }), vars: { a: at(a), b: at(b), farthest: at(m), distance: dmax.toFixed(1) }, note: `Farthest point ${at(m)} is ${dmax.toFixed(1)} from ${at(a)}–${at(b)}, within ε = ${eps}: drop the ${b - a - 1} points between.` });
      continue;
    }
    keep[at(m)] = 1;
    trace?.push({ line: 5, ...draw(pts, current(), { candidate: seg, hot: [at(m)] }), vars: { a: at(a), b: at(b), farthest: at(m), distance: dmax.toFixed(1) }, note: `Point ${at(m)} is ${dmax.toFixed(1)} from ${at(a)}–${at(b)}, more than ε = ${eps}: keep it and split there.` });
    stack.push([m, b], [a, m]);
  }
  return current();
}

/** Keep the point farthest from the current edge whenever it is more than ε away; recurse on both halves. */
export function solve(pts) {
  const trace = createTrace(1500);
  const stats = { distances: 0 };
  const kept = rdpKeep(pts, TOLERANCE, trace, stats);
  return result(pts, kept, trace, 6, `Kept ${kept.length} of ${pts.length} points with ε = ${TOLERANCE}.`, { 'Distance checks': stats.distances });
}
