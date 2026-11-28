// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, stepOf } from './common.js';

export const meta = { id: 'unsorted-array', name: 'Unsorted array' };

export const pseudocode = [
  'insert(k): append k at the end of the array',
  'pop(): scan the whole array for the smallest key',
  '    swap it with the last key, remove the last slot and return it',
  'return the answers',
];

/** Insert in O(1); pop scans all n keys, O(n). */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const A = [];
  let comparisons = 0;
  let moves = 0;
  const slots = (marks = {}) => ({ title: 'Keys in arrival order', cells: A.length ? [...A] : ['(empty)'], marks });
  for (const o of operations(input)) {
    if (o.op === 'insert') {
      A.push(o.key);
      moves++;
      answers[o.row] = 'added';
      trace.push(stepOf(input, answers, o.row, { line: 1, slots: slots({ [A.length - 1]: 'accent' }), vars: { n: A.length, comparisons }, note: `insert ${o.key}: appended, no comparisons.` }));
      continue;
    }
    if (!A.length) {
      answers[o.row] = 'empty';
      trace.push(stepOf(input, answers, o.row, { line: 2, slots: slots(), vars: { n: 0, comparisons }, note: 'pop: the queue is empty.' }));
      continue;
    }
    let m = 0;
    for (let i = 1; i < A.length; i++) {
      comparisons++;
      if (A[i] < A[m]) m = i;
    }
    const key = A[m];
    const scanned = A.length;
    const marks = Object.fromEntries(A.map((_, i) => [i, 'muted']));
    marks[m] = 'good';
    const before = [...A];
    A[m] = A[A.length - 1];
    A.pop();
    if (m < A.length) moves++;
    answers[o.row] = String(key);
    trace.push(stepOf(input, answers, o.row, { line: 3, slots: { title: 'Keys in arrival order (before the pop)', cells: before, marks }, vars: { n: A.length, comparisons }, note: `pop: scanned ${scanned} keys (${scanned - 1} comparisons) and removed the smallest, ${key}; the last key fills its slot.` }));
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves },
    trace: trace.finish(stepOf(input, answers, -1, { line: 4, slots: slots(), vars: { n: A.length, comparisons }, note: `${comparisons} comparisons in all.` })),
  };
}
