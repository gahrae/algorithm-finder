// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'builtin-indexof', name: 'Array indexOf', everyday: true };

export const pseudocode = [
  'const i = values.indexOf(target)   (compares with ===, from the front)',
  'return i   (−1 means not found)',
];

/** JavaScript's own linear search. Not an algorithm of its own: the engine does the loop. */
export function solve({ values, target }) {
  const trace = createTrace(10);
  const index = values.indexOf(target);
  trace.push({ line: 1, highlight: index >= 0 ? [index] : [], vars: { target, index }, note: index >= 0 ? `indexOf returns ${index}, the first position holding ${target}.` : `indexOf returns −1: ${target} is not in the list.` });
  return {
    index,
    summary: { 'Found at': index >= 0 ? index : 'not found' },
    trace: trace.finish({ line: 2, done: index >= 0 ? [index] : [], marks: index >= 0 ? { [index]: 'found' } : {}, vars: { target, index }, note: index >= 0 ? `Found ${target} at position ${index}.` : `${target} is not in the list.` }),
  };
}
