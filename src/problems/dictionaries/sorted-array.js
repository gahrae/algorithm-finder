// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';

export const meta = { id: 'sorted-array', name: 'Sorted array (binary search)' };

export const pseudocode = [
  'rank(k): lo ← 0, hi ← n − 1; while lo ≤ hi: mid ← ⌊(lo + hi)/2⌋; compare k with A[mid] and keep the half that could hold k',
  'find(k): i ← rank(k); found if A[i] = k',
  'insert(k): if not found, shift A[i..n−1] one place right and put k at A[i]',
  'delete(k): if found, shift A[i+1..n−1] one place left',
  'return the answers',
];

/** Keys kept in order, so a search halves the range each step: O(log n) to find, O(n) to insert or delete. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const A = [];
  let comparisons = 0;
  let moves = 0;
  const slots = (marks = {}) => ({ title: 'Keys, kept in increasing order', cells: A.length ? [...A] : ['(empty)'], marks });
  // Number of keys smaller than k, and whether k itself is there. One three-way comparison per probe.
  const rank = (k) => {
    let lo = 0;
    let hi = A.length - 1;
    const marks = {};
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      comparisons++;
      if (k < A[mid]) {
        marks[mid] = 'muted';
        hi = mid - 1;
      } else if (k > A[mid]) {
        marks[mid] = 'muted';
        lo = mid + 1;
      } else {
        marks[mid] = 'good';
        return { i: mid, hit: true, marks };
      }
    }
    return { i: lo, hit: false, marks };
  };
  for (const o of operations(input)) {
    const { i, hit, marks } = rank(o.key);
    const probes = Object.keys(marks).length;
    let line = 2;
    let shifted = 0;
    if (o.op === 'insert') {
      line = 3;
      if (!hit) {
        shifted = A.length - i;
        A.splice(i, 0, o.key);
        moves += shifted + 1;
        for (const k of Object.keys(marks)) if (Number(k) >= i) delete marks[k];
        marks[i] = 'accent';
      }
      answers[o.row] = answerFor.insert(!hit);
    } else if (o.op === 'delete') {
      line = 4;
      if (hit) {
        shifted = A.length - i - 1;
        A.splice(i, 1);
        moves += shifted;
      }
      answers[o.row] = answerFor.delete(hit);
    } else answers[o.row] = answerFor.find(hit);
    const shiftNote = shifted ? ` Shifted ${shifted} key${shifted === 1 ? '' : 's'}.` : '';
    trace.push(stepOf(input, answers, o.row, { line, slots: slots(o.op === 'delete' ? {} : marks), vars: { n: A.length, comparisons, moves }, note: `${o.op} ${o.key}: ${probes} comparison${probes === 1 ? '' : 's'}, ${answers[o.row]}.${shiftNote}` }));
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, slots: slots(), vars: { n: A.length, comparisons, moves }, note: `${comparisons} key comparisons and ${moves} moves in all.` })),
  };
}
