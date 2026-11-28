// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { runOps, result, sizeOf, stepOf } from './common.js';

export const meta = { id: 'path-compression', name: 'Weighted quick-union with path compression' };

export const pseudocode = [
  'parent[i] ← i and size[i] ← 1 for every element',
  'root(p): walk up to the root r; then walk the same path again, setting parent[x] ← r for every x on it',
  'find p q: same set if root(p) = root(q)',
  'union p q: if root(p) ≠ root(q): link the smaller tree\'s root under the larger\'s',
  'return the answers',
];

/** Weighted quick-union, plus every find flattens the path it walked. Nearly constant amortised time per operation. */
export function solve(input) {
  const n = sizeOf(input);
  const trace = createTrace(1500);
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  const counter = { accesses: 0 };
  const root = (p, hot) => {
    hot.set(p, 'accent');
    let r = p;
    for (;;) {
      counter.accesses++;
      if (parent[r] === r) break;
      counter.accesses++;
      r = parent[r];
      hot.set(r, 'accent');
    }
    // Second pass: point everything on the path straight at the root.
    while (p !== r) {
      counter.accesses++;
      const next = parent[p];
      if (next !== r) {
        parent[p] = r;
        counter.accesses++;
        hot.set(p, 'hot');
      }
      p = next;
    }
    return r;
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
      if (size[a] > size[b]) [a, b] = [b, a];
      parent[a] = b;
      counter.accesses++;
      size[b] += size[a];
      hot.set(a, 'hot');
      return true;
    },
  };
  trace.push(stepOf(input, [], -1, { line: 1, slots: { title: impl.title, cells: [...parent] }, note: `${n} one-element trees, each of size 1.` }));
  const answers = runOps(input, impl, trace, { find: 3, union: 4 });
  return result(input, impl, answers, trace, 5);
}
