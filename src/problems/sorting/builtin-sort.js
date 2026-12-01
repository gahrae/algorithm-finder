// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'builtin-sort', name: 'Array sort', everyday: true, stable: true };

export const pseudocode = [
  'values.sort((a, b) => a − b)   (sorts in place; without the function it compares as strings)',
  'return values',
];

/** JavaScript's own sort. Not an algorithm of its own: the engine picks the method. */
export function solve({ values }) {
  const trace = createTrace(10);
  const a = [...values];
  trace.push({ line: 1, array: [...a], note: 'Before: the comparison function makes it compare numbers, not strings.' });
  let comparisons = 0;
  a.sort((x, y) => {
    comparisons++;
    return x - y;
  });
  return {
    sorted: a,
    summary: { Comparisons: comparisons },
    trace: trace.finish({ array: [...a], done: a.map((_, i) => i), line: 2, vars: { comparisons }, note: `Sorted. The comparison function was called ${comparisons} time${comparisons === 1 ? '' : 's'}; how many depends on the JavaScript engine.` }),
  };
}
