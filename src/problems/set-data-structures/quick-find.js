// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { runOps, result, sizeOf, stepOf } from './common.js';

export const meta = { id: 'quick-find', name: 'Quick-find (label every element)' };

export const pseudocode = [
  'id[i] ← i for every element   (each element starts in its own set, labelled by itself)',
  'find p q: same set if id[p] = id[q]',
  'union p q: a ← id[p], b ← id[q]; if a ≠ b: change every id[i] equal to a into b',
  'return the answers',
];

/** Every element carries its set's label: finds are O(1), but a union relabels by scanning all n. */
export function solve(input) {
  const n = sizeOf(input);
  const trace = createTrace(1500);
  const id = Array.from({ length: n }, (_, i) => i);
  const counter = { accesses: 0 };
  const read = (i) => (counter.accesses++, id[i]);
  const impl = {
    counter,
    parent: id,
    title: 'id[]: the label of each element\'s set',
    connected(p, q, hot) {
      hot.set(p, 'good');
      hot.set(q, 'good');
      const same = read(p) === read(q);
      if (!same) hot.set(q, 'bad');
      return same;
    },
    union(p, q, hot) {
      const a = read(p);
      const b = read(q);
      if (a === b) return false;
      for (let i = 0; i < n; i++) {
        if (read(i) === a) {
          id[i] = b;
          counter.accesses++;
          hot.set(i, 'accent');
        }
      }
      return true;
    },
  };
  trace.push(stepOf(input, [], -1, { line: 1, slots: { title: impl.title, cells: [...id] }, note: `${n} elements, each in a set of its own.` }));
  const answers = runOps(input, impl, trace, { find: 2, union: 3 });
  return result(input, impl, answers, trace, 4);
}
