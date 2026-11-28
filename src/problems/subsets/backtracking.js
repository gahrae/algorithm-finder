// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'backtracking', name: 'Recursive include or exclude' };

export const pseudocode = [
  'choose(j):   (items 1 … j are already decided)',
  '    if j = n: output the subset; return',
  '    choose(j + 1)                       (without item j + 1)',
  '    add item j + 1; choose(j + 1)       (with item j + 1)',
  '    remove item j + 1',
  'choose(0)',
];

/**
 * Decide each item in turn, first leaving it out and then putting it in,
 * the branching used by backtracking searches such as subset sum.
 */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  let calls = 0;
  function choose(j) {
    calls++;
    if (j === n) {
      g.output();
      g.step({ line: 2, vars: { depth: j, calls }, note: `All ${n} items decided: output ${g.subsets.length === 1 ? 'the first' : 'this'} subset.` });
      return;
    }
    choose(j + 1);
    g.toggle(j);
    g.step({ line: 4, hot: [j], vars: { depth: j, calls }, note: `Now try the subsets that include item ${j + 1}.` });
    choose(j + 1);
    g.toggle(j);
    g.step({ line: 5, hot: [j], vars: { depth: j, calls }, note: `Back up: remove item ${j + 1}.` });
  }
  choose(0);
  return g.result(6, `All ${g.subsets.length} subsets, using ${calls} calls.`, { Calls: calls });
}
