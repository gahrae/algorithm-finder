// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared bookkeeping for the selection algorithms: counts comparisons and
// records trace steps with the array as it is at that moment.
import { createTrace } from '../../lib/trace.js';

/** Returns an error message if k is not a valid rank for this list, else null. */
export function badRank(values, k) {
  if (!values.length) return 'The list is empty, so there is no k-th smallest item.';
  if (!Number.isInteger(k) || k < 1 || k > values.length) return `k must be a whole number from 1 to ${values.length}.`;
  return null;
}

export function makeCounter(values, k, limit = 1500) {
  const a = [...values];
  const trace = createTrace(limit);
  const stats = { comparisons: 0 };
  return {
    a,
    stats,
    trace,
    /** a[i] < a[j]? counted. */
    less(i, j) {
      stats.comparisons++;
      return a[i] < a[j];
    },
    swap(i, j) {
      [a[i], a[j]] = [a[j], a[i]];
    },
    step(s) {
      trace.push({ array: [...a], ...s, vars: { k, comparisons: stats.comparisons, ...s.vars } });
    },
    /** Lomuto partition of a[lo..hi] around a[hi]; returns the pivot's final index. */
    partition(lo, hi) {
      let i = lo;
      for (let j = lo; j < hi; j++) {
        if (this.less(j, hi)) {
          if (i !== j) this.swap(i, j);
          i++;
        }
      }
      if (i !== hi) this.swap(i, hi);
      return i;
    },
    result(t, line, note) {
      const value = a[t];
      return {
        value,
        summary: { Answer: value, Comparisons: stats.comparisons },
        stats,
        trace: trace.finish({ array: [...a], done: [t], marks: { [t]: `k=${k}` }, line, note, vars: { k, comparisons: stats.comparisons } }),
      };
    },
  };
}

/** The usual quickselect loop; choosePivot(lo, hi) returns an index in lo..hi. */
export function quickselect(values, k, choosePivot, how) {
  const bad = badRank(values, k);
  if (bad) return { error: bad };
  const c = makeCounter(values, k);
  const t = k - 1;
  let lo = 0;
  let hi = values.length - 1;
  const fixed = [];
  while (lo < hi) {
    const p = choosePivot(lo, hi);
    if (p !== hi) c.swap(p, hi);
    const pivot = c.a[hi];
    c.step({ line: 3, range: [lo, hi], marks: { [hi]: 'pivot' }, done: [...fixed], pointers: { target: t }, note: `Pivot ${pivot} (the ${how}), moved to the end of a[${lo}..${hi}].` });
    const before = c.stats.comparisons;
    const i = c.partition(lo, hi);
    fixed.push(i);
    c.step({ line: 4, range: [lo, hi], marks: { [i]: 'pivot' }, done: [...fixed], pointers: { target: t }, note: `Partitioned with ${c.stats.comparisons - before} comparisons: ${pivot} lands at position ${i}.` });
    if (i === t) break;
    if (t < i) hi = i - 1;
    else lo = i + 1;
    c.step({ line: 6, range: [lo, hi], done: [...fixed], pointers: { target: t }, note: t < i ? `Position ${t} is left of the pivot: keep a[${lo}..${hi}].` : `Position ${t} is right of the pivot: keep a[${lo}..${hi}].` });
  }
  return c.result(t, 7, `The ${ordinal(k)} smallest is ${c.a[t]}, after ${c.stats.comparisons} comparisons.`);
}

export const quickselectPseudocode = (pivotRule) => [
  'lo ← 0; hi ← n − 1; t ← k − 1',
  'while lo < hi:',
  `    ${pivotRule}, and move it to a[hi]`,
  '    partition a[lo..hi]: smaller items to the left; the pivot lands at p',
  '    if p = t: stop',
  '    if t < p: hi ← p − 1   else: lo ← p + 1',
  'return a[t]',
];

export function ordinal(k) {
  const s = k % 100 >= 11 && k % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] ?? 'th';
  return `${k}${s}`;
}
