// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, saTable, answerQueries, summary } from './common.js';

export const meta = { id: 'naive-sort', name: 'Suffix array by sorting suffixes' };

export const pseudocode = [
  'make the list of start positions 0, 1, …, n − 1',
  'sort it with merge sort, comparing two suffixes character by character',
  'for each query q: binary search for the first and the last suffix that starts with q',
  '    report the start positions in that block',
  'return the matches',
];

/** Sort the n suffixes directly. O(n log n) suffix comparisons, each up to n characters: O(n² log n) worst case. */
export function solve(input) {
  const text = input.text ?? '';
  const n = text.length;
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  // a before b? Compare the suffixes character by character.
  const less = (a, b) => {
    for (;;) {
      if (b >= n) {
        counter.comparisons++;
        return false;
      }
      if (a >= n) {
        counter.comparisons++;
        return true;
      }
      counter.comparisons++;
      if (text[a] !== text[b]) return text[a] < text[b];
      a++;
      b++;
    }
  };
  let sa = Array.from({ length: n }, (_, i) => i);
  trace.push({ line: 1, rows: rows(text), table: saTable(text, sa, {}, 'The suffixes, not yet sorted'), note: `${n} suffixes, one starting at each position.` });
  // Bottom-up merge sort, one trace step per pass.
  for (let width = 1; width < n; width *= 2) {
    const next = [];
    for (let lo = 0; lo < n; lo += 2 * width) {
      const a = sa.slice(lo, Math.min(lo + width, n));
      const b = sa.slice(Math.min(lo + width, n), Math.min(lo + 2 * width, n));
      let i = 0;
      let j = 0;
      while (i < a.length && j < b.length) next.push(less(b[j], a[i]) ? b[j++] : a[i++]);
      while (i < a.length) next.push(a[i++]);
      while (j < b.length) next.push(b[j++]);
    }
    sa = next;
    trace.push({ line: 2, rows: rows(text), table: saTable(text, sa, {}, `After merging runs of ${width} into runs of ${2 * width}`), vars: { 'character comparisons': counter.comparisons }, note: `Merge pass done: sorted runs are now ${Math.min(2 * width, n)} long.` });
  }
  const build = counter.comparisons;
  counter.comparisons = 0;
  const found = answerQueries(input, sa, counter, trace, 3, 4);
  return { found, sa, summary: summary(found, build, n, counter.comparisons), trace: trace.finish({ line: 5, rows: rows(text), table: saTable(text, sa), vars: { 'build comparisons': build, 'search comparisons': counter.comparisons }, note: `Built with ${build} character comparisons; the queries took ${counter.comparisons}.` }) };
}
