// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { runOps, result, sizeOf, stepOf } from './common.js';

export const meta = { id: 'weighted-quick-union', name: 'Weighted quick-union' };

export const pseudocode = [
  'parent[i] ← i and size[i] ← 1 for every element',
  'root(p): while parent[p] ≠ p: p ← parent[p]',
  'find p q: same set if root(p) = root(q)',
  'union p q: a ← root(p), b ← root(q); if a ≠ b: link the root of the smaller tree under the other',
  '    and add the smaller size to the larger',
  'return the answers',
];

/** Quick-union that always hangs the smaller tree under the larger, so no tree is taller than lg n. */
export function solve(input) {
  const n = sizeOf(input);
  const trace = createTrace(1500);
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  const counter = { accesses: 0 };
  const root = (p, hot) => {
    hot.set(p, 'accent');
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
    title: 'parent[]: each element\'s parent (sizes are kept on the roots)',
    connected(p, q, hot) {
      const a = root(p, hot);
      const b = root(q, hot);
      hot.set(a, a === b ? 'good' : 'bad');
      hot.set(b, a === b ? 'good' : 'bad');
      return a === b;
    },
    union(p, q, hot) {
      let a = root(p, hot);
      let b = root(q, hot);
      if (a === b) return false;
      if (size[a] > size[b]) [a, b] = [b, a]; // a is now the smaller tree
      parent[a] = b;
      counter.accesses++;
      size[b] += size[a];
      hot.set(a, 'hot');
      return true;
    },
  };
  trace.push(stepOf(input, [], -1, { line: 1, slots: { title: impl.title, cells: [...parent] }, note: `${n} one-element trees, each of size 1.` }));
  const answers = runOps(input, impl, trace, { find: 3, union: 4 });
  return result(input, impl, answers, trace, 6);
}
