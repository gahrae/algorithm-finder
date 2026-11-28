// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitInput, centreOf, add, convexHull, baseShapes, toView } from './geometry.js';

export const meta = { id: 'brute-force', name: 'All pairs, then hull' };

export const pseudocode = [
  'S ← empty list',
  'for each point a in A:',
  '    for each point b in B:',
  '        add a + b to S',
  'H ← convex hull of S',
  'return H',
];

/** Add every point of A to every point of B, then take the convex hull. O(nm log nm). */
export function solve(points) {
  const { A, B } = splitInput(points);
  const c = centreOf(B);
  const trace = createTrace(1500);
  let tests = 0;
  const base = baseShapes(A, B, null, null);
  if (!A.length || !B.length) {
    return { polygon: [], summary: { 'Point sums': 0, 'Orientation tests': 0, 'Sum corners': 0 }, trace: trace.finish({ line: 6, shapes: base, note: 'A or B is empty, so the sum is empty.' }) };
  }
  const S = [];
  const dots = [];
  trace.push({ line: 1, shapes: base, note: `A has ${A.length} points and B has ${B.length}, so there will be ${A.length * B.length} sums.` });
  for (const a of A) {
    for (const b of B) {
      const q = add(a, b);
      S.push(q);
      const v = toView(q, c);
      dots.push({ type: 'circle', x: v.x, y: v.y, r: 3, cls: 'muted' });
    }
    trace.push({
      line: 4,
      shapes: [...base, ...dots, { type: 'circle', x: a.x, y: a.y, r: 9, cls: 'hot' }],
      vars: { sums: S.length },
      note: `Add (${a.x}, ${a.y}) to each of the ${B.length} points of B.`,
    });
  }
  const hull = convexHull(S, () => tests++, (chain) => {
    trace.push({ line: 5, shapes: [...base, ...dots, { type: 'polyline', pts: chain.map((q) => toView(q, c)), cls: 'hot' }], vars: { sums: S.length, 'orientation tests': tests }, note: 'Build the hull of all the sums, one point at a time.' });
  });
  const view = hull.map((q) => toView(q, c));
  return {
    polygon: hull,
    summary: { 'Point sums': S.length, 'Orientation tests': tests, 'Sum corners': hull.length },
    trace: trace.finish({
      line: 6,
      shapes: [...base, ...dots, { type: 'polygon', pts: view, cls: 'hull' }],
      vars: { sums: S.length, 'orientation tests': tests, corners: hull.length },
      note: `The sum has ${hull.length} corners. ${S.length - hull.length} of the ${S.length} sums were inside it.`,
    }),
  };
}
