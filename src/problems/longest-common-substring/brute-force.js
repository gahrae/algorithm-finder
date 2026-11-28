// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, rows, summary } from './common.js';

export const meta = { id: 'brute-force', name: 'Brute force (every pair of starts)' };

export const pseudocode = [
  'best ← 0',
  'for each start i in A and each start j in B:',
  '    len ← 0;  while A[i + len] = B[j + len]: len ← len + 1',
  '    if len > best: best ← len, and remember i and j',
  'return the best substring',
];

/** Tries every pair of starting positions: O(nm · L) time, where L is the answer's length. */
export function solve({ a = '', b = '' }) {
  const trace = createTrace(1500);
  let comparisons = 0;
  let best = [0, 0, 0];
  trace.push({ line: 1, rows: rows(a, b), note: 'Line up every start in A with every start in B and see how far they agree.' });
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      let len = 0;
      while (i + len < a.length && j + len < b.length) {
        comparisons++;
        if (a[i + len] !== b[j + len]) break;
        len++;
      }
      if (len > best[2]) {
        best = [i, j, len];
        trace.push({ line: 4, rows: rows(a, b, { best }), vars: { i, j, best: len, comparisons }, note: `A[${i}..] and B[${j}..] agree for ${len} character${len === 1 ? '' : 's'}: the longest so far.` });
      } else if (len > 0) {
        trace.push({ line: 3, rows: rows(a, b, { best, hot: [i, j, len] }), vars: { i, j, len, comparisons }, note: `A[${i}..] and B[${j}..] agree for ${len}, not more than ${best[2]}.` });
      }
    }
  }
  const res = answer(a, best[2], best[0], best[1]);
  return { ...res, summary: summary(res, comparisons), trace: trace.finish({ line: 5, rows: rows(a, b, { best }), vars: { comparisons }, note: res.length ? `Longest common substring "${res.substring}", length ${res.length}, after ${comparisons} comparisons.` : 'The strings share no character.' }) };
}
