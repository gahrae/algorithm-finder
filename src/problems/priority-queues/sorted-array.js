// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, stepOf } from './common.js';

export const meta = { id: 'sorted-array', name: 'Sorted array' };

export const pseudocode = [
  'keep the keys in decreasing order, so the smallest is always last',
  'insert(k): j ← n; while j > 0 and A[j − 1] < k: A[j] ← A[j − 1]; j ← j − 1   (as in insertion sort)',
  '    A[j] ← k',
  'pop(): remove and return the last key',
  'return the answers',
];

/** Insert like one step of insertion sort, O(n); pop is O(1). */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const A = [];
  let comparisons = 0;
  let moves = 0;
  const slots = (marks = {}) => ({ title: 'Keys in decreasing order (smallest last)', cells: A.length ? [...A] : ['(empty)'], marks });
  for (const o of operations(input)) {
    if (o.op === 'insert') {
      let j = A.length;
      A.push(o.key);
      const marks = {};
      while (j > 0) {
        comparisons++;
        if (!(A[j - 1] < o.key)) break;
        A[j] = A[j - 1];
        moves++;
        marks[j] = 'muted';
        j--;
      }
      A[j] = o.key;
      moves++;
      marks[j] = 'accent';
      answers[o.row] = 'added';
      const shifted = A.length - 1 - j;
      trace.push(stepOf(input, answers, o.row, { line: shifted ? 2 : 3, slots: slots(marks), vars: { n: A.length, comparisons, moves }, note: `insert ${o.key}: ${shifted} smaller key${shifted === 1 ? '' : 's'} shifted right to make room.` }));
    } else {
      answers[o.row] = A.length ? String(A.pop()) : 'empty';
      trace.push(stepOf(input, answers, o.row, { line: 4, slots: slots(), vars: { n: A.length, comparisons, moves }, note: A.length || answers[o.row] !== 'empty' ? `pop: took ${answers[o.row]} off the end, no comparisons.` : 'pop: the queue is empty.' }));
    }
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, slots: slots(), vars: { n: A.length, comparisons, moves }, note: `${comparisons} comparisons and ${moves} moves in all.` })),
  };
}
