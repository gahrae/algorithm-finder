// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitCurves, dist, fmt, link, backtrack, tableStep } from './curves.js';

export const meta = { id: 'discrete-frechet', name: 'Discrete Fréchet distance' };

export const pseudocode = [
  'c[0][0] ← d(A0, B0)',
  'first column and row: c[i][0] ← max(c[i−1][0], d(Ai, B0)); c[0][j] likewise',
  'for i ← 1 to n − 1, for j ← 1 to m − 1:',
  '    best ← min(c[i−1][j], c[i−1][j−1], c[i][j−1])',
  '    c[i][j] ← max(best, d(Ai, Bj))',
  'walk back from c[n−1][m−1] to read off the coupling',
  'return c[n−1][m−1], the length of the longest link',
];

/**
 * Eiter and Mannila's dynamic programme. c[i][j] is the shortest possible
 * "longest link" for walking A0..Ai and B0..Bj together, both moving forward.
 */
export function solve(points) {
  const trace = createTrace(1500);
  const { A, B, ia, ib } = splitCurves(points);
  const n = A.length;
  const m = B.length;
  if (!n || !m) {
    return { distance: null, coupling: null, summary: { Distance: '–', 'Distance computations': 0 }, trace: trace.finish({ line: 7, note: 'Need at least one point in each curve (two points in total).' }) };
  }
  const c = Array.from({ length: n }, () => new Array(m).fill(null));
  const showTable = n * m <= 400;
  const snap = (i, j, line, note) =>
    trace.push({
      line,
      candidate: [ia[i], ib[j]],
      table: showTable ? tableStep('c[i][j]: best longest link so far', c, { [`${i},${j}`]: 'hot' }) : undefined,
      vars: { i, j, 'd(Ai, Bj)': fmt(dist(A[i], B[j])), 'c[i][j]': fmt(c[i][j]) },
      note,
    });
  c[0][0] = dist(A[0], B[0]);
  snap(0, 0, 1, `Both walks start together: the leash is ${fmt(c[0][0])}.`);
  for (let i = 1; i < n; i++) {
    c[i][0] = Math.max(c[i - 1][0], dist(A[i], B[0]));
    snap(i, 0, 2, `B stays at B0 while A reaches A${i}.`);
  }
  for (let j = 1; j < m; j++) {
    c[0][j] = Math.max(c[0][j - 1], dist(A[0], B[j]));
    snap(0, j, 2, `A stays at A0 while B reaches B${j}.`);
  }
  for (let i = 1; i < n; i++) {
    for (let j = 1; j < m; j++) {
      const best = Math.min(c[i - 1][j], c[i - 1][j - 1], c[i][j - 1]);
      c[i][j] = Math.max(best, dist(A[i], B[j]));
      snap(i, j, 5, `Best way into (A${i}, B${j}) has longest link ${fmt(best)}; this link is ${fmt(dist(A[i], B[j]))}, so c = ${fmt(c[i][j])}.`);
    }
  }
  const coupling = backtrack(c, n, m);
  trace.push({ line: 6, shapes: coupling.map(([i, j]) => link(A[i], B[j], 'split')), note: 'Walk back from the last cell, always to the smallest of the three cells before it, to read off the coupling.' });
  let worst = coupling[0];
  for (const [i, j] of coupling) if (dist(A[i], B[j]) > dist(A[worst[0]], B[worst[1]])) worst = [i, j];
  const marks = {};
  for (const [i, j] of coupling) marks[`${i},${j}`] = 'good';
  marks[`${worst[0]},${worst[1]}`] = 'bad';
  const distance = c[n - 1][m - 1];
  const result = trace.finish({
    line: 7,
    shapes: [...coupling.map(([i, j]) => link(A[i], B[j], 'split')), link(A[worst[0]], B[worst[1]], 'bad')],
    table: showTable ? tableStep('c[i][j], with the optimal coupling', c, marks) : undefined,
    vars: { distance: fmt(distance), links: coupling.length },
    note: `Discrete Fréchet distance ${fmt(distance)}: the longest link in the best coupling, A${worst[0]} to B${worst[1]}.`,
  });
  return { distance, coupling: coupling.map(([i, j]) => [ia[i], ib[j]]), summary: { Distance: fmt(distance), 'Distance computations': n * m }, trace: result };
}
