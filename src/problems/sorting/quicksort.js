// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter } from './counter.js';

export const meta = { id: 'quicksort', name: 'Quicksort (last item as pivot)', stable: false };

export const pseudocode = [
  'quicksort(lo, hi):',
  '    if lo ≥ hi: return',
  '    pivot ← a[hi]; i ← lo',
  '    for j ← lo to hi − 1:',
  '        if a[j] < pivot: swap a[i] and a[j]; i ← i + 1',
  '    swap a[i] and a[hi]   (the pivot is now in its final place)',
  '    quicksort(lo, i − 1); quicksort(i + 1, hi)',
];

/** Lomuto partitioning around the last item. Simple, and slow on sorted input. */
export function solve({ values }) {
  return quicksort(values, (lo, hi) => hi, 'last item');
}

export function quicksort(values, choosePivot, how) {
  const c = makeCounter(values);
  const n = c.a.length;
  const done = new Set();

  function sort(lo, hi) {
    if (lo > hi) return;
    if (lo === hi) {
      done.add(lo);
      return;
    }
    const p = choosePivot(lo, hi);
    if (p !== hi) c.swap(p, hi);
    const pivot = c.a[hi];
    c.step({ line: 3, range: [lo, hi], marks: { [hi]: 'pivot' }, done: [...done], note: `Partition a[${lo}..${hi}] around ${pivot} (the ${how}).` });
    let i = lo;
    for (let j = lo; j < hi; j++) {
      const smaller = c.less(j, hi);
      c.step({ line: 5, range: [lo, hi], compare: [j, hi], marks: { [hi]: 'pivot' }, pointers: { i, j }, done: [...done], note: smaller ? `${c.a[j]} < ${pivot}: move it to the left part.` : `${c.a[j]} ≥ ${pivot}: leave it.` });
      if (smaller) {
        if (i !== j) c.swap(i, j);
        i++;
      }
    }
    if (i !== hi) c.swap(i, hi);
    done.add(i);
    c.step({ line: 6, range: [lo, hi], swap: [i, hi], marks: { [i]: 'pivot' }, done: [...done], note: `${pivot} lands at position ${i}: everything left of it is smaller.` });
    sort(lo, i - 1);
    sort(i + 1, hi);
  }
  sort(0, n - 1);
  return c.result(7, `Sorted with ${c.stats.comparisons} comparisons.`);
}
