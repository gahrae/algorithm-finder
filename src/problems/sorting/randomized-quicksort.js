// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { quicksort } from './quicksort.js';
import { mulberry32 } from '../../lib/rng.js';

export const meta = { id: 'randomized-quicksort', name: 'Quicksort (random pivot)', stable: false };

export const pseudocode = [
  'quicksort(lo, hi):',
  '    if lo ≥ hi: return',
  '    swap a random item of a[lo..hi] into a[hi]; pivot ← a[hi]; i ← lo',
  '    for j ← lo to hi − 1:',
  '        if a[j] < pivot: swap a[i] and a[j]; i ← i + 1',
  '    swap a[i] and a[hi]   (the pivot is now in its final place)',
  '    quicksort(lo, i − 1); quicksort(i + 1, hi)',
];

/**
 * Same partitioning, but the pivot is a random item. The random numbers are
 * seeded from the input, so the same input always gives the same run.
 */
export function solve({ values }) {
  const rand = mulberry32(values.length * 7919 + values.reduce((s, v, i) => s + v * (i + 1), 0));
  return quicksort(values, (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)), 'randomly chosen item');
}
