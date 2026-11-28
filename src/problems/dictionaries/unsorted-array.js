// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';

export const meta = { id: 'unsorted-array', name: 'Unsorted array (sequential search)' };

export const pseudocode = [
  'find(k): look at A[0], A[1], … in turn; stop when A[i] = k',
  'insert(k): if find(k) fails, append k at the end',
  'delete(k): if find(k) succeeds at i, move the last key into A[i] and shrink by one',
  'return the answers',
];

/** Keys in no particular order. Every search may look at every key: O(n) per operation. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const A = [];
  let comparisons = 0;
  let moves = 0;
  const slots = (marks = {}) => ({ title: 'Keys, in the order they arrived', cells: A.length ? [...A] : ['(empty)'], marks });
  const search = (k) => {
    const marks = {};
    for (let i = 0; i < A.length; i++) {
      comparisons++;
      if (A[i] === k) {
        marks[i] = 'good';
        return { at: i, marks };
      }
      marks[i] = 'muted';
    }
    return { at: -1, marks };
  };
  for (const o of operations(input)) {
    const { at, marks } = search(o.key);
    let line = 1;
    if (o.op === 'insert') {
      line = 2;
      if (at < 0) {
        A.push(o.key);
        moves++;
        marks[A.length - 1] = 'accent';
      }
      answers[o.row] = answerFor.insert(at < 0);
    } else if (o.op === 'delete') {
      line = 3;
      if (at >= 0) {
        A[at] = A[A.length - 1];
        A.pop();
        moves++;
      }
      answers[o.row] = answerFor.delete(at >= 0);
    } else answers[o.row] = answerFor.find(at >= 0);
    const looked = Object.keys(marks).filter((i) => marks[i] !== 'accent').length;
    trace.push(stepOf(input, answers, o.row, { line, slots: slots(o.op === 'delete' ? {} : marks), vars: { n: A.length, comparisons }, note: `${o.op} ${o.key}: looked at ${looked} key${looked === 1 ? '' : 's'}, ${answers[o.row]}.` }));
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves },
    trace: trace.finish(stepOf(input, answers, -1, { line: 4, slots: slots(), vars: { n: A.length, comparisons }, note: `${comparisons} key comparisons in all.` })),
  };
}
