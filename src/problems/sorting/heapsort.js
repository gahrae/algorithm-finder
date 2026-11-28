// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter } from './counter.js';

export const meta = { id: 'heapsort', name: 'Heapsort', stable: false };

export const pseudocode = [
  'for k ← ⌊n/2⌋ − 1 down to 0: sink(k, n)      (build a max-heap)',
  'for end ← n − 1 down to 1:',
  '    swap a[0] and a[end]   (largest item to its final place)',
  '    sink(0, end)',
  'sink(k, size): while a child of k is larger, swap k with its larger child and continue from there',
];

/** Build a max-heap in the array, then repeatedly move the maximum to the end. In place. */
export function solve({ values }) {
  const c = makeCounter(values);
  const n = c.a.length;
  const doneFrom = (end) => Array.from({ length: n - end }, (_, k) => end + k);

  function sink(k, size, line, end) {
    for (;;) {
      let child = 2 * k + 1;
      if (child >= size) return;
      if (child + 1 < size && c.less(child, child + 1)) child++;
      if (!c.less(k, child)) return;
      c.step({ line, compare: [k, child], swap: [k, child], range: [0, size - 1], done: doneFrom(end), note: `${c.a[k]} is smaller than its child ${c.a[child]}: swap them.` });
      c.swap(k, child);
      k = child;
    }
  }

  for (let k = Math.floor(n / 2) - 1; k >= 0; k--) {
    c.step({ line: 1, highlight: [k], done: [], note: `Building the heap: sink a[${k}].` });
    sink(k, n, 5, n);
  }
  for (let end = n - 1; end >= 1; end--) {
    c.step({ line: 3, swap: [0, end], range: [0, end], done: doneFrom(end + 1), note: `The largest remaining item, ${c.a[0]}, goes to position ${end}.` });
    c.swap(0, end);
    sink(0, end, 4, end);
  }
  return c.result(2, `Sorted with ${c.stats.comparisons} comparisons.`);
}
