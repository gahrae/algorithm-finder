// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeCounter, badRank, ordinal } from './common.js';

export const meta = { id: 'median-of-medians', name: 'Median of medians' };

export const pseudocode = [
  'select(lo, hi, t):   (find the item that belongs at position t)',
  '    if a[lo..hi] has at most 5 items: insertion sort it; return',
  '    split a[lo..hi] into groups of 5; sort each group; move its median to the front',
  '    select the median of those medians (recursion); call it mom',
  '    partition a[lo..hi] around mom; mom lands at p',
  '    if t = p: return',
  '    if t < p: select(lo, p − 1, t)   else: select(p + 1, hi, t)',
  'select(0, n − 1, k − 1); return a[k − 1]',
];

/**
 * Quickselect with a pivot that is guaranteed to be near the middle: the
 * median of the medians of groups of five (Blum, Floyd, Pratt, Rivest and
 * Tarjan). Linear time in the worst case.
 */
export function solve({ values, k }) {
  const bad = badRank(values, k);
  if (bad) return { error: bad };
  const c = makeCounter(values, k);
  const a = c.a;
  const fixed = [];
  let depth = 0;

  function insertionSort(lo, hi) {
    for (let i = lo + 1; i <= hi; i++) for (let j = i; j > lo && c.less(j, j - 1); j--) c.swap(j, j - 1);
  }

  function select(lo, hi, t) {
    depth++;
    while (true) {
      if (hi - lo + 1 <= 5) {
        insertionSort(lo, hi);
        c.step({ line: 2, range: [lo, hi], highlight: [t], done: [...fixed], vars: { depth }, note: `Only ${hi - lo + 1} item${hi === lo ? '' : 's'} left in a[${lo}..${hi}]: sort them directly.` });
        break;
      }
      let m = 0;
      for (let g = lo; g <= hi; g += 5) {
        const e = Math.min(g + 4, hi);
        insertionSort(g, e);
        c.swap(g + Math.floor((e - g) / 2), lo + m);
        m++;
      }
      const medians = Array.from({ length: m }, (_, i) => lo + i);
      c.step({ line: 3, range: [lo, hi], highlight: medians, done: [...fixed], vars: { depth }, note: `Sorted ${m} groups of up to 5 and moved their medians to a[${lo}..${lo + m - 1}].` });
      const mid = lo + Math.floor((m - 1) / 2);
      select(lo, lo + m - 1, mid);
      const mom = a[mid];
      c.step({ line: 4, range: [lo, hi], marks: { [mid]: 'mom' }, done: [...fixed], vars: { depth }, note: `The median of the ${m} medians is ${mom}: use it as the pivot${depth > 1 ? ' (inside a recursive call on medians)' : ''}.` });
      c.swap(mid, hi);
      const p = c.partition(lo, hi);
      if (depth === 1) fixed.push(p);
      c.step({ line: 5, range: [lo, hi], marks: { [p]: 'mom' }, done: [...fixed], vars: { depth }, note: `Partitioned around ${mom}: it lands at position ${p}, with ${p - lo} smaller items and ${hi - p} others in the range.` });
      if (t === p) break;
      if (t < p) hi = p - 1;
      else lo = p + 1;
      c.step({ line: 7, range: [lo, hi], done: [...fixed], vars: { depth }, note: `Keep a[${lo}..${hi}], the side that holds position ${t}.` });
    }
    depth--;
  }

  select(0, a.length - 1, k - 1);
  return c.result(k - 1, 8, `The ${ordinal(k)} smallest is ${a[k - 1]}, after ${c.stats.comparisons} comparisons.`);
}
