// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { badRank, ordinal } from './common.js';

export const meta = { id: 'builtin-sort', name: 'Array sort, then pick', everyday: true };

export const pseudocode = [
  'const sorted = [...values].sort((a, b) => a − b)   (sort a copy, so values is unchanged)',
  'return sorted[k − 1]',
];

/** Sort a copy with JavaScript's own sort, then read position k − 1. Not an algorithm of its own. */
export function solve({ values, k }) {
  const bad = badRank(values, k);
  if (bad) return { error: bad };
  const trace = createTrace(10);
  trace.push({ line: 1, array: [...values], vars: { k }, note: 'Before: copy the list, then sort the copy.' });
  let comparisons = 0;
  const sorted = [...values].sort((x, y) => {
    comparisons++;
    return x - y;
  });
  const value = sorted[k - 1];
  return {
    value,
    summary: { Answer: value, Comparisons: comparisons },
    trace: trace.finish({ array: sorted, done: [k - 1], marks: { [k - 1]: `k=${k}` }, line: 2, vars: { k, comparisons }, note: `The ${ordinal(k)} smallest is ${value}. The comparison function was called ${comparisons} times; how many depends on the JavaScript engine.` }),
  };
}
