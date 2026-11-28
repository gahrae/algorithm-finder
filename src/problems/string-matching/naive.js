// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, rows, summary } from './common.js';

export const meta = { id: 'naive', name: 'Brute force' };

export const pseudocode = [
  'for s ← 0 to n − m:',
  '    j ← 0',
  '    while j < m and T[s + j] = P[j]: j ← j + 1',
  '    if j = m: report a match at s',
  'return the matches',
];

/** Try every shift; compare left to right until a mismatch. O(nm) worst case. */
export function solve({ text, pattern }) {
  const n = text.length;
  const m = pattern.length;
  const trace = createTrace(1500);
  const c = makeCounter();
  const found = [];
  if (m === 0) return { found, summary: summary(found, c), trace: trace.finish({ line: 5, rows: rows(text, pattern, 0), note: 'An empty pattern is not searched for.' }) };
  for (let s = 0; s + m <= n; s++) {
    const compared = {};
    let j = 0;
    while (j < m) {
      c.comparisons++;
      const ok = text[s + j] === pattern[j];
      compared[s + j] = ok ? 'good' : 'bad';
      if (!ok) break;
      j++;
    }
    if (j === m) found.push(s);
    trace.push({ line: j === m ? 4 : 3, rows: rows(text, pattern, s, { compared, found }), vars: { s, comparisons: c.comparisons }, note: j === m ? `Match at ${s}.` : `Shift ${s}: mismatch after ${j} matching character${j === 1 ? '' : 's'}.` });
  }
  return { found, summary: summary(found, c), trace: trace.finish({ line: 5, rows: rows(text, pattern, Math.max(0, n - m), { found }), vars: { comparisons: c.comparisons }, note: `${found.length} match${found.length === 1 ? '' : 'es'} with ${c.comparisons} character comparisons.` }) };
}
