// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeSearch, isSorted, NEEDS_SORTED } from './common.js';
import { binarySearch } from './binary-search.js';

export const meta = { id: 'exponential-search', name: 'Exponential search' };

export const pseudocode = [
  'if n = 0: return "not found"',
  'bound ← 1',
  'while bound < n and a[bound] < target: bound ← 2 · bound',
  'binary search a[⌊bound / 2⌋ .. min(bound, n − 1)]:',
  '    mid ← middle of the range; if a[mid] = target: return mid',
  '    if a[mid] < target: keep the right half',
  '    else: keep the left half',
  'return "not found"',
];

/** Double a bound until it passes the target, then binary search the last gap. Cheap when the target is near the front. */
export function solve({ values, target }) {
  if (!isSorted(values)) return { error: NEEDS_SORTED };
  const c = makeSearch(values, target);
  const n = values.length;
  if (n === 0) return c.result(-1, 1, 'The list is empty.');
  let bound = 1;
  while (bound < n) {
    const v = c.probe(bound);
    const less = v < target;
    c.step({ line: 3, compare: [bound], muted: [], pointers: { bound }, vars: { bound }, note: less ? `a[${bound}] = ${v} < ${target}: double the bound.` : `a[${bound}] = ${v} ≥ ${target}: the target, if present, is at or before position ${bound}.` });
    if (!less) break;
    bound *= 2;
  }
  const lo = Math.floor(bound / 2);
  const hi = Math.min(bound, n - 1);
  c.step({ line: 4, range: [lo, hi], pointers: { lo, hi }, vars: { bound }, note: `Binary search positions ${lo} to ${hi}.` });
  return binarySearch(c, target, lo, hi, { line: 8, mid: 5, lower: 6, upper: 7, extraVars: { bound } });
}
