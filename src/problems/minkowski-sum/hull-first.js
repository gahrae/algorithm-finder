// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitInput, centreOf, add, convexHull, baseShapes, toView } from './geometry.js';

export const meta = { id: 'hull-first', name: 'Hulls first, then all pairs' };

export const pseudocode = [
  'P ← convex hull of A; Q ← convex hull of B',
  'S ← empty list',
  'for each corner p of P and each corner q of Q:',
  '    add p + q to S',
  'H ← convex hull of S',
  'return H',
];

/** Interior points cannot reach the hull of the sum, so drop them first. */
export function solve(points) {
  const { A, B } = splitInput(points);
  const c = centreOf(B);
  const trace = createTrace(1500);
  let tests = 0;
  const count = () => tests++;
  if (!A.length || !B.length) {
    return { polygon: [], summary: { 'Point sums': 0, 'Orientation tests': 0, 'Sum corners': 0 }, trace: trace.finish({ line: 6, shapes: baseShapes(A, B, null, null), note: 'A or B is empty, so the sum is empty.' }) };
  }
  const P = convexHull(A, count);
  const Q = convexHull(B, count);
  const base = baseShapes(A, B, P, Q);
  trace.push({
    line: 1,
    shapes: base,
    vars: { 'A corners': P.length, 'B corners': Q.length, 'orientation tests': tests },
    note: `Only ${P.length} of A's ${A.length} points and ${Q.length} of B's ${B.length} are corners of their hulls.`,
  });
  const S = [];
  const dots = [];
  for (const p of P) {
    for (const q of Q) {
      const v = toView(add(p, q), c);
      S.push(add(p, q));
      dots.push({ type: 'circle', x: v.x, y: v.y, r: 3, cls: 'muted' });
    }
    trace.push({ line: 4, shapes: [...base, ...dots, { type: 'circle', x: p.x, y: p.y, r: 9, cls: 'hot' }], vars: { sums: S.length }, note: `Add corner (${p.x}, ${p.y}) to each corner of B's hull.` });
  }
  const hull = convexHull(S, count, (chain) => {
    trace.push({ line: 5, shapes: [...base, ...dots, { type: 'polyline', pts: chain.map((q) => toView(q, c)), cls: 'hot' }], vars: { sums: S.length, 'orientation tests': tests }, note: 'Build the hull of the corner sums.' });
  });
  return {
    polygon: hull,
    summary: { 'Point sums': S.length, 'Orientation tests': tests, 'Sum corners': hull.length },
    trace: trace.finish({
      line: 6,
      shapes: [...base, ...dots, { type: 'polygon', pts: hull.map((q) => toView(q, c)), cls: 'hull' }],
      vars: { sums: S.length, 'orientation tests': tests, corners: hull.length },
      note: `The sum has ${hull.length} corners, from ${S.length} corner sums.`,
    }),
  };
}
