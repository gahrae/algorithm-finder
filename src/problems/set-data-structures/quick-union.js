// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { runOps, result, sizeOf, stepOf } from './common.js';

export const meta = { id: 'quick-union', name: 'Quick-union (forest of trees)' };

export const pseudocode = [
  'parent[i] ← i for every element   (each element is the root of its own tree)',
  'root(p): while parent[p] ≠ p: p ← parent[p]',
  'find p q: same set if root(p) = root(q)',
  'union p q: if root(p) ≠ root(q): parent[root(p)] ← root(q)',
  'return the answers',
];

/** Each set is a tree; union links one root under the other. Fast unions, but trees can grow tall: O(n) per operation. */
export function solve(input) {
  const n = sizeOf(input);
  const trace = createTrace(1500);
  const parent = Array.from({ length: n }, (_, i) => i);
  const counter = { accesses: 0 };
  const root = (p, hot) => {
    hot.set(p, 'accent');
    // algs4 cost model: each loop test reads parent[p], and so does each step.
    for (;;) {
      counter.accesses++;
      if (parent[p] === p) break;
      counter.accesses++;
      p = parent[p];
      hot.set(p, 'accent');
    }
    return p;
  };
  const impl = {
    counter,
    parent,
    title: 'parent[]: each element\'s parent (a root is its own parent)',
    connected(p, q, hot) {
      const a = root(p, hot);
      const b = root(q, hot);
      hot.set(a, a === b ? 'good' : 'bad');
      hot.set(b, a === b ? 'good' : 'bad');
      return a === b;
    },
    union(p, q, hot) {
      const a = root(p, hot);
      const b = root(q, hot);
      if (a === b) return false;
      parent[a] = b;
      counter.accesses++;
      hot.set(a, 'hot');
      return true;
    },
  };
  trace.push(stepOf(input, [], -1, { line: 1, slots: { title: impl.title, cells: [...parent] }, note: `${n} one-element trees.` }));
  const answers = runOps(input, impl, trace, { find: 3, union: 4 });
  return result(input, impl, answers, trace, 5);
}
