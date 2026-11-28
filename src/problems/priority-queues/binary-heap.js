// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, stepOf } from './common.js';

export const meta = { id: 'binary-heap', name: 'Binary heap' };

export const pseudocode = [
  'the array is a complete binary tree: the children of slot i are slots 2i + 1 and 2i + 2, and every parent ≤ its children',
  'insert(k): put k in the next free slot, then swim: while k < its parent, swap them',
  'pop(): take the root (the smallest); move the last key to the root',
  '    sink: while it is larger than its smaller child, swap them',
  'return the answers',
];

/** Both operations follow one root-to-leaf path: O(log n) each. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const A = [];
  let comparisons = 0;
  let moves = 0;
  const less = (i, j) => {
    comparisons++;
    return A[i] < A[j];
  };
  const swap = (i, j) => {
    [A[i], A[j]] = [A[j], A[i]];
    moves += 2;
  };
  const view = (path = [], end = 'good') => {
    const nodes = {};
    A.forEach((k, i) => {
      nodes[i] = { label: k, left: 2 * i + 1 < A.length ? 2 * i + 1 : undefined, right: 2 * i + 2 < A.length ? 2 * i + 2 : undefined, cls: i === path[path.length - 1] ? end : path.includes(i) ? 'accent' : null };
    });
    const marks = Object.fromEntries(path.map((i) => [i, 'accent']));
    if (path.length) marks[path[path.length - 1]] = end;
    return { tree: { nodes, roots: A.length ? [0] : [], title: `${A.length} keys` }, slots: { title: 'The same heap as an array', cells: A.length ? [...A] : ['(empty)'], marks: A.length ? marks : {} } };
  };
  for (const o of operations(input)) {
    if (o.op === 'insert') {
      A.push(o.key);
      moves++;
      let k = A.length - 1;
      const path = [k];
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (!less(k, p)) break;
        swap(k, p);
        k = p;
        path.push(k);
      }
      answers[o.row] = 'added';
      const up = path.length - 1;
      trace.push(stepOf(input, answers, o.row, { line: 2, ...view(path), vars: { n: A.length, comparisons, moves }, note: `insert ${o.key}: added at the bottom and swam up ${up} level${up === 1 ? '' : 's'}.` }));
      continue;
    }
    if (!A.length) {
      answers[o.row] = 'empty';
      trace.push(stepOf(input, answers, o.row, { line: 3, ...view(), vars: { n: 0, comparisons, moves }, note: 'pop: the queue is empty.' }));
      continue;
    }
    const top = A[0];
    const last = A.pop();
    const path = [];
    if (A.length) {
      A[0] = last;
      moves++;
      let k = 0;
      path.push(0);
      for (;;) {
        let c = 2 * k + 1;
        if (c >= A.length) break;
        if (c + 1 < A.length && less(c + 1, c)) c++;
        if (!less(c, k)) break;
        swap(c, k);
        k = c;
        path.push(k);
      }
    }
    answers[o.row] = String(top);
    trace.push(stepOf(input, answers, o.row, { line: 4, ...view(path, 'accent'), vars: { n: A.length, comparisons, moves }, note: `pop: returned ${top}; ${last} moved to the root and sank ${Math.max(0, path.length - 1)} level${path.length === 2 ? '' : 's'}.` }));
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, ...view(), vars: { n: A.length, comparisons, moves }, note: `${comparisons} comparisons and ${moves} moves in all.` })),
  };
}
