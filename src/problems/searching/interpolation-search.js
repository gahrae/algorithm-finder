// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeSearch, isSorted, NEEDS_SORTED } from './common.js';

export const meta = { id: 'interpolation-search', name: 'Interpolation search' };

export const pseudocode = [
  'lo ← 0; hi ← n − 1',
  'while lo ≤ hi and a[lo] ≤ target ≤ a[hi]:',
  '    if a[lo] = a[hi]: pos ← lo',
  '    else: pos ← lo + ⌊(target − a[lo]) · (hi − lo) / (a[hi] − a[lo])⌋',
  '    if a[pos] = target: return pos',
  '    if a[pos] < target: lo ← pos + 1',
  '    else: hi ← pos − 1',
  'return "not found"',
];

/**
 * Guess where the target should be from the values at the two ends, the
 * way you open a phone book near "S" for Smith. Probes counts the items
 * compared with the target, including the two ends read to make the guess.
 */
export function solve({ values, target }) {
  if (!isSorted(values)) return { error: NEEDS_SORTED };
  const c = makeSearch(values, target);
  const a = values;
  let lo = 0;
  let hi = a.length - 1;
  const seen = new Set();
  const look = (i) => {
    // Each array item read counts once per round; the ends are re-read only when they change.
    if (!seen.has(i)) {
      seen.add(i);
      return c.probe(i);
    }
    return a[i];
  };
  while (lo <= hi) {
    const vlo = look(lo);
    const vhi = look(hi);
    if (target < vlo || target > vhi) {
      c.step({ line: 2, range: [lo, hi], highlight: [lo, hi], pointers: { lo, hi }, note: `${target} is outside a[${lo}] = ${vlo} .. a[${hi}] = ${vhi}, so it is not here.` });
      break;
    }
    const pos = vlo === vhi ? lo : lo + Math.floor(((target - vlo) * (hi - lo)) / (vhi - vlo));
    const v = look(pos);
    if (v === target) {
      c.step({ line: 5, range: [lo, hi], compare: [pos], pointers: { lo, pos, hi }, note: `Estimate position ${pos}: a[${pos}] = ${v}, found it.` });
      return c.result(pos, 5, `Found ${target} at position ${pos} after ${c.stats.probes} probe${c.stats.probes === 1 ? '' : 's'}.`);
    }
    if (v < target) {
      c.step({ line: 6, range: [lo, hi], compare: [pos], pointers: { lo, pos, hi }, note: `Estimate position ${pos}: a[${pos}] = ${v} < ${target}, look right of it.` });
      lo = pos + 1;
    } else {
      c.step({ line: 7, range: [lo, hi], compare: [pos], pointers: { lo, pos, hi }, note: `Estimate position ${pos}: a[${pos}] = ${v} > ${target}, look left of it.` });
      hi = pos - 1;
    }
  }
  return c.result(-1, 8, `${target} is not in the list (${c.stats.probes} probe${c.stats.probes === 1 ? '' : 's'}).`);
}
