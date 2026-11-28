// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter } from './counter.js';

export const meta = { id: 'insertion-sort', name: 'Insertion sort', stable: true };

export const pseudocode = [
  'for i ← 1 to n − 1:',
  '    j ← i',
  '    while j > 0 and a[j − 1] > a[j]:',
  '        swap a[j − 1] and a[j]; j ← j − 1',
  'return a',
];

/** Grow a sorted prefix one item at a time, sliding each new item left into place. */
export function solve({ values }) {
  const c = makeCounter(values);
  const n = c.a.length;
  for (let i = 1; i < n; i++) {
    let j = i;
    c.step({ line: 1, highlight: [i], done: range(0, i), note: `Take a[${i}] = ${c.a[i]} and slide it left into the sorted part.` });
    while (j > 0 && c.less(j, j - 1)) {
      c.step({ line: 3, compare: [j - 1, j], done: range(0, i + 1).filter((k) => k !== j), note: `${c.a[j - 1]} > ${c.a[j]}: swap.` });
      c.swap(j - 1, j);
      j--;
    }
    if (j > 0) c.step({ line: 3, compare: [j - 1, j], note: `${c.a[j - 1]} ≤ ${c.a[j]}: it stays at position ${j}.` });
  }
  return c.result(5, `Sorted with ${c.stats.comparisons} comparisons.`);
}

const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
