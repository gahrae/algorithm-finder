// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'lexicographic', name: 'Next permutation (lexicographic order)' };

export const pseudocode = [
  'a ← 1, 2, …, n; output a',
  'repeat:',
  '    i ← the last position with a[i] < a[i + 1]; if there is none: stop',
  '    j ← the last position after i with a[i] < a[j]',
  '    swap a[i] and a[j]',
  '    reverse a[i + 1 .. n − 1]',
  '    output a',
];

/** Step from each permutation to the next one in dictionary order, starting from 1 2 … n. */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  const a = g.a;
  const less = (x, y) => {
    g.stats.comparisons++;
    return x < y;
  };
  g.output();
  g.step({ line: 1, note: 'Start with the items in increasing order: the first permutation in dictionary order.' });
  while (true) {
    let i = n - 2;
    while (i >= 0 && !less(a[i], a[i + 1])) i--;
    if (i < 0) break;
    let j = n - 1;
    while (!less(a[i], a[j])) j--;
    g.step({ line: 4, hot: [i, j], accent: range(i + 1, n), note: `a[${i}] = ${a[i]} is the last item smaller than its right neighbour; a[${j}] = ${a[j]} is the last item after it that is larger.` });
    g.swap(i, j);
    for (let lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) g.swap(lo, hi);
    g.output();
    g.step({ line: 7, hot: [i], accent: range(i + 1, n), note: `Swapped them and reversed everything after position ${i}.` });
  }
  return g.result(3, `No position has a[i] < a[i + 1]: ${a.join(' ') || 'the empty arrangement'} is the last permutation.`, { Comparisons: g.stats.comparisons });
}

const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
