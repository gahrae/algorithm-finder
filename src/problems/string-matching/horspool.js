// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, rows, summary } from './common.js';

export const meta = { id: 'horspool', name: 'Boyer–Moore–Horspool' };

export const pseudocode = [
  'shift[c] ← m for every character c; for j ← 0 to m − 2: shift[P[j]] ← m − 1 − j',
  's ← 0',
  'while s ≤ n − m:',
  '    compare P with T[s..s+m−1] from right to left',
  '    if all match: report a match at s',
  '    s ← s + shift[T[s + m − 1]]   (jump by the last character of the window)',
  'return the matches',
];

/** Compare from the right and skip ahead using a bad-character table. Fast on average, O(nm) worst. */
export function solve({ text, pattern }) {
  const n = text.length;
  const m = pattern.length;
  const trace = createTrace(1500);
  const c = makeCounter();
  const found = [];
  if (m === 0) return { found, summary: summary(found, c), trace: trace.finish({ line: 7, rows: rows(text, pattern, 0), note: 'An empty pattern is not searched for.' }) };
  const shift = new Map();
  for (let j = 0; j < m - 1; j++) shift.set(pattern[j], m - 1 - j);
  const shiftOf = (ch) => shift.get(ch) ?? m;
  const keys = [...shift.keys()];
  const table = { title: 'Shift for each character (others: ' + m + ')', cols: keys, cells: [keys.map((k) => shift.get(k))] };
  trace.push({ line: 1, rows: rows(text, pattern, 0), table, note: `Characters near the end of the pattern give short shifts; a character not in it shifts the whole length, ${m}.` });
  let s = 0;
  while (s <= n - m) {
    const compared = {};
    let j = m - 1;
    while (j >= 0) {
      c.comparisons++;
      const ok = text[s + j] === pattern[j];
      compared[s + j] = ok ? 'good' : 'bad';
      if (!ok) break;
      j--;
    }
    if (j < 0) found.push(s);
    const last = text[s + m - 1];
    const by = shiftOf(last);
    trace.push({ line: j < 0 ? 5 : 6, rows: rows(text, pattern, s, { compared, found }), table, vars: { s, comparisons: c.comparisons, 'next shift': by }, note: `${j < 0 ? `Match at ${s}. ` : ''}Window ends in "${last}", so jump ${by}.` });
    s += by;
  }
  return { found, summary: summary(found, c), trace: trace.finish({ line: 7, rows: rows(text, pattern, Math.max(0, n - m), { found }), table, vars: { comparisons: c.comparisons }, note: `${found.length} match${found.length === 1 ? '' : 'es'} with ${c.comparisons} character comparisons.` }) };
}
