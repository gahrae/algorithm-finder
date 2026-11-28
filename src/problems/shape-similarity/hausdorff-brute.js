// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitCurves, dist, fmt, link } from './curves.js';

export const meta = { id: 'hausdorff-brute', name: 'Hausdorff distance (all pairs)' };

export const pseudocode = [
  'compute d(a, b) for every vertex a of A and b of B',
  'for each a in A: near(a) ← smallest d(a, b)',
  'for each b in B: near(b) ← smallest d(a, b)',
  'H ← the largest of all the near values',
  'return H and the pair that gives it',
];

/** Symmetric Hausdorff distance between the vertex sets of A and B, from the full distance table. O(nm). */
export function solve(points) {
  const trace = createTrace(1500);
  const { A, B, ia, ib } = splitCurves(points);
  const n = A.length;
  const m = B.length;
  if (!n || !m) {
    return { distance: null, pair: null, summary: { Distance: '–', 'Distance computations': 0 }, trace: trace.finish({ line: 5, note: 'Need at least one point in each curve (two points in total).' }) };
  }
  const d = A.map((a) => B.map((b) => dist(a, b)));
  const computations = n * m;
  trace.push({ line: 1, shapes: computations <= 2000 ? A.flatMap((a) => B.map((b) => link(a, b, 'muted'))) : [], vars: { pairs: computations }, note: `Measure all ${n} × ${m} = ${computations} vertex pairs.` });

  let best = -1;
  let pair = null;
  const consider = (val, i, j, line, from) => {
    const better = val > best;
    if (better) {
      best = val;
      pair = [i, j];
    }
    trace.push({
      line,
      highlight: [from === 'A' ? ia[i] : ib[j]],
      candidate: [ia[i], ib[j]],
      shapes: pair ? [link(A[pair[0]], B[pair[1]], 'bad')] : [],
      vars: { near: fmt(val), H: fmt(best) },
      note: `Nearest to ${from}${from === 'A' ? i : j} is ${from === 'A' ? 'B' + j : 'A' + i}, at ${fmt(val)}${better ? ': the largest so far.' : '.'}`,
    });
  };
  for (let i = 0; i < n; i++) {
    let j0 = 0;
    for (let j = 1; j < m; j++) if (d[i][j] < d[i][j0]) j0 = j;
    consider(d[i][j0], i, j0, 2, 'A');
  }
  for (let j = 0; j < m; j++) {
    let i0 = 0;
    for (let i = 1; i < n; i++) if (d[i][j] < d[i0][j]) i0 = i;
    consider(d[i0][j], i0, j, 3, 'B');
  }
  const [pi, pj] = pair;
  const result = trace.finish({
    line: 5,
    shapes: [link(A[pi], B[pj], 'bad'), { type: 'circle', x: A[pi].x, y: A[pi].y, r: best, cls: 'query' }],
    highlight: [ia[pi], ib[pj]],
    vars: { H: fmt(best), computations },
    note: `Hausdorff distance ${fmt(best)}, between A${pi} and B${pj}.`,
  });
  return { distance: best, pair: [ia[pi], ib[pj]], summary: { Distance: fmt(best), 'Distance computations': computations }, trace: result };
}
