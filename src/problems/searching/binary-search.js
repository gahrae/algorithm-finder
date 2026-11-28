// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeSearch, isSorted, NEEDS_SORTED } from './common.js';

export const meta = { id: 'binary-search', name: 'Binary search' };

export const pseudocode = [
  'lo ← 0; hi ← n − 1',
  'while lo ≤ hi:',
  '    mid ← lo + ⌊(hi − lo) / 2⌋',
  '    if a[mid] = target: return mid',
  '    if a[mid] < target: lo ← mid + 1   (drop the left half)',
  '    else: hi ← mid − 1                 (drop the right half)',
  'return "not found"',
];

/** Compare with the middle item and throw away the half that can't hold the target. */
export function solve({ values, target }) {
  if (!isSorted(values)) return { error: NEEDS_SORTED };
  const c = makeSearch(values, target);
  return binarySearch(c, target, 0, values.length - 1, { line: 7 });
}

/** Binary search a[lo..hi]; shared with exponential search. `lines` maps to the caller's pseudocode. */
export function binarySearch(c, target, lo, hi, { line = 7, mid: midLine = 4, lower = 5, upper = 6, extraVars = {} } = {}) {
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const v = c.probe(mid);
    if (v === target) {
      c.step({ line: midLine, range: [lo, hi], compare: [mid], pointers: { lo, mid, hi }, vars: extraVars, note: `a[${mid}] = ${v}: found it.` });
      return c.result(mid, midLine, `Found ${target} at position ${mid} after ${c.stats.probes} probe${c.stats.probes === 1 ? '' : 's'}.`);
    }
    if (v < target) {
      c.step({ line: lower, range: [lo, hi], compare: [mid], pointers: { lo, mid, hi }, vars: extraVars, note: `a[${mid}] = ${v} < ${target}: the target can only be to the right.` });
      lo = mid + 1;
    } else {
      c.step({ line: upper, range: [lo, hi], compare: [mid], pointers: { lo, mid, hi }, vars: extraVars, note: `a[${mid}] = ${v} > ${target}: the target can only be to the left.` });
      hi = mid - 1;
    }
  }
  return c.result(-1, line, `${target} is not in the list (${c.stats.probes} probe${c.stats.probes === 1 ? '' : 's'}).`);
}
