// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, rows, summary } from './common.js';

export const meta = { id: 'dp', name: 'Dynamic programming table' };

export const pseudocode = [
  'L[i][j] ← length of the longest common suffix of A[1..i] and B[1..j]   (0 on the borders)',
  'for i ← 1 to n:',
  '    for j ← 1 to m:',
  '        if A[i] = B[j]: L[i][j] ← L[i − 1][j − 1] + 1   else L[i][j] ← 0',
  '        if L[i][j] > best: best ← L[i][j], ending at i in A and j in B',
  'return the best substring',
];

/** Fills an n × m table of common suffix lengths: O(nm) time. */
export function solve({ a = '', b = '' }) {
  const n = a.length;
  const m = b.length;
  const trace = createTrace(1500);
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  let comparisons = 0;
  let best = [0, 0, 0];
  const tbl = (i, marks = {}) => ({
    title: 'L[i][j]: how many characters before A[i] and B[j] (included) agree',
    rows: [...a],
    cols: [...b],
    cells: L.slice(1).map((r, r0) => (r0 < i ? r.slice(1) : r.slice(1).map(() => ''))),
    marks,
  });
  trace.push({ line: 1, rows: rows(a, b), table: tbl(0), note: 'Each cell will say how long a common piece ends at that pair of positions.' });
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      comparisons++;
      L[i][j] = a[i - 1] === b[j - 1] ? L[i - 1][j - 1] + 1 : 0;
      if (L[i][j] > best[2]) best = [i - L[i][j], j - L[i][j], L[i][j]];
    }
    const marks = {};
    for (let j = 1; j <= m; j++) if (L[i][j] > 0) marks[`${i - 1},${j - 1}`] = 'hot';
    if (best[2]) for (let t = 0; t < best[2]; t++) marks[`${best[0] + t},${best[1] + t}`] = 'good';
    trace.push({ line: 5, rows: rows(a, b, { best }), table: tbl(i, marks), vars: { i, best: best[2], comparisons }, note: `Row ${i} (A[${i}] = ${a[i - 1] === ' ' ? 'space' : a[i - 1]}) done. Longest so far: ${best[2]}.` });
  }
  const res = answer(a, best[2], best[0], best[1]);
  const marks = {};
  for (let t = 0; t < best[2]; t++) marks[`${best[0] + t},${best[1] + t}`] = 'good';
  return { ...res, summary: summary(res, comparisons), trace: trace.finish({ line: 6, rows: rows(a, b, { best }), table: tbl(n, marks), vars: { comparisons }, note: res.length ? `The largest cell is ${res.length}: "${res.substring}". ${comparisons} cells, one comparison each.` : 'Every cell is 0: no common character.' }) };
}
