// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { patternsOf, rows, summary } from './common.js';

export const meta = { id: 'scan', name: 'No index (scan the text)' };

export const pseudocode = [
  'build nothing',
  'for each query q: for each start s ← 0 to n − |q|:',
  '    compare q with the text at s, left to right, until a character differs',
  '    if all of q matched: report s',
  'return the matches',
];

/** The baseline: brute-force search of the whole text for every query, O(n·m) each. */
export function solve(input) {
  const text = input.text ?? '';
  const n = text.length;
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  const found = {};
  trace.push({ line: 1, rows: rows(text), note: 'No preparation: every query reads the text again.' });
  for (const p of patternsOf(input)) {
    const m = p.length;
    found[p] = [];
    for (let s = 0; s + m <= n; s++) {
      const marks = {};
      let k = 0;
      while (k < m) {
        counter.comparisons++;
        const ok = text[s + k] === p[k];
        marks[s + k] = ok ? 'good' : 'bad';
        if (!ok) break;
        k++;
      }
      if (k === m) found[p].push(s);
      if (trace.steps.length < 1400) trace.push({ line: k === m ? 4 : 3, rows: rows(text, { marks, pattern: p, offset: s }), vars: { query: p, s, comparisons: counter.comparisons }, note: k === m ? `"${p}" found at ${s}.` : `Position ${s}: mismatch after ${k} character${k === 1 ? '' : 's'}.` });
    }
  }
  const total = Object.values(found).reduce((t, f) => t + f.length, 0);
  return { found, summary: summary(found, 0, 0, counter.comparisons), trace: trace.finish({ line: 5, rows: rows(text), vars: { comparisons: counter.comparisons }, note: `${total} match${total === 1 ? '' : 'es'} with ${counter.comparisons} character comparisons and no index.` }) };
}
