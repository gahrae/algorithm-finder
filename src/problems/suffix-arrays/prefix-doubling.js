// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, saTable, answerQueries, summary, mergeSort } from './common.js';

export const meta = { id: 'prefix-doubling', name: 'Suffix array by prefix doubling' };

export const pseudocode = [
  'rank[i] ← the character at i   (suffixes sorted by their first character)',
  'k ← 1; while some ranks are tied:',
  '    merge sort the positions by the pair (rank[i], rank[i + k]), with −1 past the end',
  '    give equal pairs equal new ranks; k ← 2k   (now sorted by the first 2k characters)',
  'for each query q: binary search the sorted suffixes for the block that starts with q',
  'return the matches',
];

/** Sort by the first 1, 2, 4, … characters, reusing the previous round's ranks. About log n rounds. */
export function solve(input) {
  const text = input.text ?? '';
  const n = text.length;
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  let rank = [...text].map((c) => c.charCodeAt(0));
  let sa = Array.from({ length: n }, (_, i) => i);
  const rankTable = (k) => ({ title: `Each suffix's rank by its first ${k} character${k === 1 ? '' : 's'}`, rows: ['start', 'rank'], cols: sa.map((_, r) => r), cells: [sa, sa.map((i) => rank[i])] });
  trace.push({ line: 1, rows: rows(text), table: rankTable(1), note: 'To start, each suffix is ranked by its first character only.' });
  let rounds = 0;
  for (let k = 1; n > 1; k *= 2) {
    const key = (i) => [rank[i], i + k < n ? rank[i + k] : -1];
    // Compare two pairs of ranks: one or two integer comparisons, counted.
    const cmp = (a, b) => {
      const [a1, a2] = key(a);
      const [b1, b2] = key(b);
      counter.comparisons++;
      if (a1 !== b1) return a1 - b1;
      counter.comparisons++;
      return a2 - b2;
    };
    sa = mergeSort(sa, cmp);
    const next = new Array(n);
    next[sa[0]] = 0;
    for (let r = 1; r < n; r++) {
      const [p1, p2] = key(sa[r - 1]);
      const [c1, c2] = key(sa[r]);
      next[sa[r]] = next[sa[r - 1]] + (p1 !== c1 || p2 !== c2 ? 1 : 0);
    }
    rank = next;
    rounds++;
    const distinct = rank[sa[n - 1]] + 1;
    trace.push({ line: distinct === n ? 4 : 3, rows: rows(text), table: rankTable(2 * k), vars: { k: 2 * k, 'distinct ranks': distinct, comparisons: counter.comparisons }, note: `Round ${rounds}: sorted by the first ${2 * k} characters using pairs of old ranks; ${distinct} of ${n} suffixes now have their own rank.` });
    if (distinct === n) break;
  }
  const build = counter.comparisons;
  counter.comparisons = 0;
  const found = answerQueries(input, sa, counter, trace, 5, 5);
  return { found, sa, summary: summary(found, build, n, counter.comparisons), trace: trace.finish({ line: 6, rows: rows(text), table: saTable(text, sa), vars: { rounds, 'build comparisons': build, 'search comparisons': counter.comparisons }, note: `Built in ${rounds} round${rounds === 1 ? '' : 's'} with ${build} rank comparisons; the queries took ${counter.comparisons} character comparisons.` }) };
}
