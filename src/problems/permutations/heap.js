// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'heap', name: "Heap's algorithm" };

export const pseudocode = [
  'a ← 1, 2, …, n; c ← n zeros; output a; i ← 1',
  'while i < n:',
  '    if c[i] < i:',
  '        if i is even: swap a[0] and a[i]   else: swap a[c[i]] and a[i]',
  '        output a; c[i] ← c[i] + 1; i ← 1',
  '    else:',
  '        c[i] ← 0; i ← i + 1',
];

/**
 * B. R. Heap's method: every permutation comes from the previous one by a
 * single swap. This is the loop form, where c[i] plays the part of the
 * loop counter in the recursive version.
 */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  const c = new Array(n).fill(0);
  g.output();
  g.step({ line: 1, note: 'Start with 1 2 … n.' });
  let i = 1;
  while (i < n) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      g.swap(j, i);
      g.output();
      g.step({ line: 5, hot: [j, i], vars: { i, c: c.join(' ') }, note: `i = ${i} is ${i % 2 === 0 ? 'even: swap with the first item' : `odd: swap with position c[${i}] = ${c[i]}`}.` });
      c[i]++;
      i = 1;
    } else {
      c[i] = 0;
      i++;
    }
  }
  return g.result(2, `Done: every permutation after the first came from exactly one swap.`);
}
