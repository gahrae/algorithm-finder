// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter, badRank, ordinal } from './common.js';

export const meta = { id: 'sort-then-pick', name: 'Sort, then pick' };

export const pseudocode = [
  'sort(lo, hi):   (merge sort)',
  '    if lo ≥ hi: return',
  '    mid ← ⌊(lo + hi) / 2⌋; sort(lo, mid); sort(mid + 1, hi)',
  '    merge the two sorted halves, comparing their front items',
  'sort(0, n − 1)',
  'return a[k − 1]',
];

/** Sort the whole list with merge sort, then read position k − 1. */
export function solve({ values, k }) {
  const bad = badRank(values, k);
  if (bad) return { error: bad };
  const c = makeCounter(values, k);
  const a = c.a;
  function sort(lo, hi) {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid + 1, hi);
    const left = a.slice(lo, mid + 1);
    const right = a.slice(mid + 1, hi + 1);
    let i = 0;
    let j = 0;
    let out = lo;
    while (i < left.length && j < right.length) {
      c.stats.comparisons++;
      a[out++] = right[j] < left[i] ? right[j++] : left[i++];
    }
    while (i < left.length) a[out++] = left[i++];
    while (j < right.length) a[out++] = right[j++];
    c.step({ line: 4, range: [lo, hi], note: `Merged a[${lo}..${mid}] and a[${mid + 1}..${hi}].` });
  }
  sort(0, a.length - 1);
  c.step({ line: 5, highlight: [k - 1], note: `Sorted with ${c.stats.comparisons} comparisons.` });
  return c.result(k - 1, 6, `The ${ordinal(k)} smallest is ${a[k - 1]}, read from the sorted list after ${c.stats.comparisons} comparisons.`);
}
