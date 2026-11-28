// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitInput, centreOf, add, sub, cross, convexHull, baseShapes, toView } from './geometry.js';

export const meta = { id: 'edge-merge', name: 'Edge merge (linear)' };

export const pseudocode = [
  'P ← convex hull of A; Q ← convex hull of B (both counterclockwise)',
  'start P and Q at their corner with the smallest y; i ← 0; j ← 0',
  'while i < |P| or j < |Q|:',
  '    add P[i] + Q[j] to the answer',
  '    compare the directions of edge P[i]→P[i+1] and edge Q[j]→Q[j+1]',
  '    step past whichever edge turns less (both if they point the same way)',
  'return the answer',
];

/** Rotate a counterclockwise polygon so it starts at its corner with the smallest y (then smallest x). */
function fromLowest(P) {
  let k = 0;
  for (let i = 1; i < P.length; i++) if (P[i].y < P[k].y || (P[i].y === P[k].y && P[i].x < P[k].x)) k = i;
  return [...P.slice(k), ...P.slice(0, k)];
}

/**
 * The edges of a convex polygon, walked counterclockwise, turn steadily
 * through 360 degrees. The sum's edges are the two edge lists merged by
 * direction. O(n log n + m log m) for the hulls, then O(n + m).
 */
export function solve(points) {
  const { A, B } = splitInput(points);
  const c = centreOf(B);
  const trace = createTrace(1500);
  let tests = 0;
  const count = () => tests++;
  if (!A.length || !B.length) {
    return { polygon: [], summary: { 'Point sums': 0, 'Orientation tests': 0, 'Sum corners': 0 }, trace: trace.finish({ line: 7, shapes: baseShapes(A, B, null, null), note: 'A or B is empty, so the sum is empty.' }) };
  }
  const P = fromLowest(convexHull(A, count));
  const Q = fromLowest(convexHull(B, count));
  const base = baseShapes(A, B, P, Q);
  trace.push({ line: 1, shapes: base, vars: { 'A corners': P.length, 'B corners': Q.length, 'orientation tests': tests }, note: `Hulls first: ${P.length} corners for A and ${Q.length} for B. The screen's y axis points down, so counterclockwise in maths terms looks clockwise here.` });
  const n = P.length;
  const m = Q.length;
  const p = (i) => P[i % n];
  const q = (j) => Q[j % m];
  const out = [];
  let i = 0;
  let j = 0;
  let sums = 0;
  trace.push({ line: 2, shapes: [...base, { type: 'circle', x: P[0].x, y: P[0].y, r: 8, cls: 'hot' }, { type: 'circle', x: Q[0].x, y: Q[0].y, r: 8, cls: 'hot' }], note: 'The corners of A and B with the smallest y add up to the corner of the sum with the smallest y.' });
  while (i < n || j < m) {
    const v = add(p(i), q(j));
    sums++;
    out.push(v);
    const eP = sub(p(i + 1), p(i));
    const eQ = sub(q(j + 1), q(j));
    count();
    const turn = cross(eP, eQ);
    const takeP = turn >= 0 && i < n;
    const takeQ = turn <= 0 && j < m;
    trace.push({
      line: 6,
      shapes: [
        ...base,
        { type: 'polyline', pts: out.map((w) => toView(w, c)), cls: 'hot' },
        { type: 'line', x1: p(i).x, y1: p(i).y, x2: p(i + 1).x, y2: p(i + 1).y, cls: takeP ? 'hot' : 'muted' },
        { type: 'line', x1: q(j).x, y1: q(j).y, x2: q(j + 1).x, y2: q(j + 1).y, cls: takeQ ? 'hot' : 'muted' },
      ],
      vars: { i, j, corners: out.length },
      note: takeP && takeQ ? 'The two edges point the same way: take both as one longer edge.' : takeP ? "A's edge turns less, so it comes next." : "B's edge turns less, so it comes next.",
    });
    if (takeP) i++;
    if (takeQ) j++;
    if (!takeP && !takeQ) break; // cannot happen with valid hulls; guards against a loop
  }
  // A degenerate sum (a point or a segment) can repeat its first corner.
  const polygon = out.filter((w, k) => k === 0 || w.x !== out[0].x || w.y !== out[0].y);
  return {
    polygon,
    summary: { 'Point sums': sums, 'Orientation tests': tests, 'Sum corners': polygon.length },
    trace: trace.finish({
      line: 7,
      shapes: [...base, { type: 'polygon', pts: polygon.map((w) => toView(w, c)), cls: 'hull' }],
      vars: { 'orientation tests': tests, corners: polygon.length },
      note: `The sum has ${polygon.length} corners; at most |P| + |Q| = ${n + m}.`,
    }),
  };
}
