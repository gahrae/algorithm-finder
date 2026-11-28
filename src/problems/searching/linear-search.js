// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeSearch } from './common.js';

export const meta = { id: 'linear-search', name: 'Linear search' };

export const pseudocode = [
  'for i ← 0 to n − 1:',
  '    if a[i] = target: return i',
  'return "not found"',
];

/** Look at every item in turn, from the front. Works on any order. */
export function solve({ values, target }) {
  const c = makeSearch(values, target);
  for (let i = 0; i < values.length; i++) {
    const v = c.probe(i);
    const hit = v === target;
    c.step({ line: 2, compare: [i], muted: range(0, i), pointers: { i }, note: hit ? `a[${i}] = ${v}: found it.` : `a[${i}] = ${v}, not ${target}: move on.` });
    if (hit) return c.result(i, 2, `Found ${target} at position ${i} after ${c.stats.probes} probe${c.stats.probes === 1 ? '' : 's'}.`);
  }
  return c.result(-1, 3, `${target} is not in the list: all ${c.stats.probes} items checked.`);
}

const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
