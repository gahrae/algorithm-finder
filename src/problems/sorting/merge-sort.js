// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter } from './counter.js';

export const meta = { id: 'merge-sort', name: 'Merge sort', stable: true };

export const pseudocode = [
  'mergesort(lo, hi):',
  '    if hi − lo < 1: return',
  '    mid ← ⌊(lo + hi) / 2⌋',
  '    mergesort(lo, mid); mergesort(mid + 1, hi)',
  '    copy a[lo..hi] to aux',
  '    merge the two sorted halves of aux back into a[lo..hi], taking the smaller front item each time',
];

/** Top-down merge sort with one auxiliary array of size n. */
export function solve({ values }) {
  const c = makeCounter(values);
  const n = c.a.length;
  const aux = new Array(n).fill(null);

  function sort(lo, hi) {
    if (hi - lo < 1) return;
    const mid = Math.floor((lo + hi) / 2);
    c.step({ line: 3, range: [lo, hi], pointers: { lo, mid, hi }, note: `Split a[${lo}..${hi}] at ${mid}.` });
    sort(lo, mid);
    sort(mid + 1, hi);
    for (let k = lo; k <= hi; k++) aux[k] = c.a[k];
    c.step({ line: 5, range: [lo, hi], aux: [...aux], note: `Both halves of a[${lo}..${hi}] are sorted; copy them to aux.` });
    let i = lo;
    let j = mid + 1;
    for (let k = lo; k <= hi; k++) {
      let from;
      if (i > mid) from = j++;
      else if (j > hi) from = i++;
      else if (c.lessValue(aux[j], aux[i])) from = j++;
      else from = i++; // ties take the left item: this keeps the sort stable
      c.set(k, aux[from]);
      c.step({ line: 6, range: [lo, hi], highlight: [k], aux: [...aux], pointers: { i, j }, note: `a[${k}] ← ${aux[from]}` });
    }
  }
  sort(0, n - 1);
  return c.result(6, `Sorted with ${c.stats.comparisons} comparisons.`);
}
