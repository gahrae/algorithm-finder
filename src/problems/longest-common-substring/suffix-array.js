// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, rows, summary } from './common.js';

export const meta = { id: 'suffix-array', name: 'Suffix array of A#B' };

export const pseudocode = [
  'S ← A + # + B   (# is a character in neither string)',
  'sort all suffixes of S   (the suffix array; here by merge sort, comparing characters)',
  'lcp[r] ← length of the common prefix of the suffixes at ranks r − 1 and r   (Kasai)',
  'for each pair of neighbouring suffixes, one starting in A and one in B:',
  '    if lcp[r] > best: best ← lcp[r]',
  'return the best substring',
];

/** A separator that occurs in neither string. */
function separator(a, b) {
  for (let c = 1; ; c++) {
    const ch = String.fromCharCode(c);
    if (!a.includes(ch) && !b.includes(ch)) return ch;
  }
}

const WINDOW = 12;

/** Merge sort, so the number of comparisons is the same in every browser. */
function mergeSort(xs, cmp) {
  if (xs.length < 2) return xs;
  const mid = xs.length >> 1;
  const left = mergeSort(xs.slice(0, mid), cmp);
  const right = mergeSort(xs.slice(mid), cmp);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) out.push(cmp(left[i], right[j]) <= 0 ? left[i++] : right[j++]);
  return out.concat(left.slice(i), right.slice(j));
}

/**
 * Sorts the suffixes of A#B, then the longest common substring is the longest
 * common prefix of two neighbouring suffixes that start in different strings.
 * Sorting by comparing strings costs O(N log N) suffix comparisons; the LCP
 * array then takes O(N) with Kasai's method.
 */
export function solve({ a = '', b = '' }) {
  const trace = createTrace(1500);
  const sep = separator(a, b);
  const s = a + sep + b;
  const N = s.length;
  let sortComparisons = 0;
  let lcpComparisons = 0;
  const cmp = (x, y) => {
    for (let t = 0; x + t < N && y + t < N; t++) {
      sortComparisons++;
      if (s[x + t] !== s[y + t]) return s[x + t] < s[y + t] ? -1 : 1;
    }
    return y - x; // the shorter suffix (larger start) comes first
  };
  const sa = mergeSort(Array.from({ length: N }, (_, i) => i), cmp);
  const rank = new Array(N);
  sa.forEach((p, r) => (rank[p] = r));
  // Kasai: walk the suffixes in text order, reusing the previous lcp minus one.
  const lcp = new Array(N).fill(0);
  let h = 0;
  for (let p = 0; p < N; p++) {
    if (rank[p] === 0) {
      h = 0;
      continue;
    }
    const q = sa[rank[p] - 1];
    while (p + h < N && q + h < N) {
      lcpComparisons++;
      if (s[p + h] !== s[q + h]) break;
      h++;
    }
    lcp[rank[p]] = h;
    if (h > 0) h--;
  }
  const from = (p) => (p < a.length ? 'A' : p > a.length ? 'B' : '#');
  const show = (p) => s.slice(p, p + 14).replace(sep, '#') + (N - p > 14 ? '…' : '');
  const tbl = (r, marks = {}) => {
    const lo = Math.max(0, Math.min(r - Math.floor(WINDOW / 2), N - WINDOW));
    const ranks = sa.slice(lo, lo + WINDOW).map((_, k) => lo + k);
    const m = {};
    for (const [k, v] of Object.entries(marks)) if (k - lo >= 0 && k - lo < WINDOW) for (let c = 0; c < 3; c++) m[`${k - lo},${c}`] = v;
    return { title: `Sorted suffixes of A#B (ranks ${lo} to ${lo + ranks.length - 1} of ${N})`, rows: ranks, cols: ['suffix', 'from', 'lcp'], cells: ranks.map((rk) => [show(sa[rk]), from(sa[rk]), rk ? lcp[rk] : '']), marks: m };
  };
  trace.push({ line: 2, rows: [{ label: 'A#B', text: s.replace(sep, '#') }], table: tbl(0), vars: { suffixes: N, 'sort comparisons': sortComparisons }, note: `Sorted ${N} suffixes, comparing ${sortComparisons} characters.` });
  trace.push({ line: 3, rows: [{ label: 'A#B', text: s.replace(sep, '#') }], table: tbl(0), vars: { 'lcp comparisons': lcpComparisons }, note: `Kasai's method fills the lcp column with ${lcpComparisons} more comparisons.` });
  let best = [0, 0, 0];
  for (let r = 1; r < N; r++) {
    const x = sa[r - 1];
    const y = sa[r];
    const fx = from(x);
    const fy = from(y);
    if (fx === '#' || fy === '#' || fx === fy) continue;
    const [pa, pb] = fx === 'A' ? [x, y - a.length - 1] : [y, x - a.length - 1];
    const better = lcp[r] > best[2];
    if (better) best = [pa, pb, lcp[r]];
    if (lcp[r] > 0 || better)
      trace.push({ line: better ? 5 : 4, rows: rows(a, b, { best, hot: better ? null : [pa, pb, lcp[r]] }), table: tbl(r, { [r - 1]: better ? 'good' : 'hot', [r]: better ? 'good' : 'hot' }), vars: { rank: r, lcp: lcp[r], best: best[2] }, note: better ? `Ranks ${r - 1} and ${r} come from different strings and share ${lcp[r]} characters: the longest so far.` : `Ranks ${r - 1} and ${r} come from different strings and share ${lcp[r]}.` });
  }
  const res = answer(a, best[2], best[0], best[1]);
  const comparisons = sortComparisons + lcpComparisons;
  return {
    ...res,
    summary: summary(res, comparisons, { 'Of which sorting': sortComparisons }),
    trace: trace.finish({ line: 6, rows: rows(a, b, { best }), table: tbl(N ? rank[best[2] ? best[0] : 0] ?? 0 : 0), vars: { comparisons }, note: res.length ? `Longest common substring "${res.substring}", length ${res.length}. ${comparisons} comparisons, ${sortComparisons} of them for sorting.` : 'No neighbouring pair from different strings shares a character.' }),
  };
}
