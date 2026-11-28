// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { splitCurves, dist, fmt, link, backtrack, tableStep } from './curves.js';

export const meta = { id: 'dtw', name: 'Dynamic time warping' };

export const pseudocode = [
  'D[0][0] ← d(A0, B0)',
  'first column and row: D[i][0] ← D[i−1][0] + d(Ai, B0); D[0][j] likewise',
  'for i ← 1 to n − 1, for j ← 1 to m − 1:',
  '    best ← min(D[i−1][j], D[i−1][j−1], D[i][j−1])',
  '    D[i][j] ← best + d(Ai, Bj)',
  'walk back from D[n−1][m−1] to read off the warping path',
  'return D[n−1][m−1], the total length of all links',
];

/** Same table as discrete Fréchet, but links are added up instead of taking the longest. O(nm). */
export function solve(points) {
  const trace = createTrace(1500);
  const { A, B, ia, ib } = splitCurves(points);
  const n = A.length;
  const m = B.length;
  if (!n || !m) {
    return { cost: null, coupling: null, summary: { 'Total cost': '–', 'Distance computations': 0 }, trace: trace.finish({ line: 7, note: 'Need at least one point in each curve (two points in total).' }) };
  }
  const D = Array.from({ length: n }, () => new Array(m).fill(null));
  const showTable = n * m <= 400;
  const snap = (i, j, line, note) =>
    trace.push({
      line,
      candidate: [ia[i], ib[j]],
      table: showTable ? tableStep('D[i][j]: cheapest total so far', D, { [`${i},${j}`]: 'hot' }) : undefined,
      vars: { i, j, 'd(Ai, Bj)': fmt(dist(A[i], B[j])), 'D[i][j]': fmt(D[i][j]) },
      note,
    });
  D[0][0] = dist(A[0], B[0]);
  snap(0, 0, 1, `Match the two first points: cost ${fmt(D[0][0])}.`);
  for (let i = 1; i < n; i++) {
    D[i][0] = D[i - 1][0] + dist(A[i], B[0]);
    snap(i, 0, 2, `A${i} matched with B0.`);
  }
  for (let j = 1; j < m; j++) {
    D[0][j] = D[0][j - 1] + dist(A[0], B[j]);
    snap(0, j, 2, `B${j} matched with A0.`);
  }
  for (let i = 1; i < n; i++) {
    for (let j = 1; j < m; j++) {
      const best = Math.min(D[i - 1][j], D[i - 1][j - 1], D[i][j - 1]);
      D[i][j] = best + dist(A[i], B[j]);
      snap(i, j, 5, `Cheapest way into (A${i}, B${j}) costs ${fmt(best)}, plus this link ${fmt(dist(A[i], B[j]))}.`);
    }
  }
  const path = backtrack(D, n, m);
  trace.push({ line: 6, shapes: path.map(([i, j]) => link(A[i], B[j], 'split')), note: 'Walk back from the last cell, always to the smallest of the three cells before it, to read off the warping path.' });
  const marks = {};
  for (const [i, j] of path) marks[`${i},${j}`] = 'good';
  const cost = D[n - 1][m - 1];
  const result = trace.finish({
    line: 7,
    shapes: path.map(([i, j]) => link(A[i], B[j], 'split')),
    table: showTable ? tableStep('D[i][j], with the warping path', D, marks) : undefined,
    vars: { cost: fmt(cost), links: path.length, 'mean link': fmt(cost / path.length) },
    note: `Total cost ${fmt(cost)} over ${path.length} links (mean link ${fmt(cost / path.length)}).`,
  });
  return {
    cost,
    coupling: path.map(([i, j]) => [ia[i], ib[j]]),
    summary: { 'Total cost': fmt(cost), 'Mean link': fmt(cost / path.length), 'Distance computations': n * m },
    trace: result,
  };
}
