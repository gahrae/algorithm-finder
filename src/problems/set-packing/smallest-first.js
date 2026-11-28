// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, nameOf, marks } from '../set-cover/sets.js';

export const meta = { id: 'smallest-first', name: 'Greedy, smallest set first' };

export const pseudocode = [
  'sort the sets by size, smallest first',
  'P ← empty;  used ← empty',
  'for each set S in that order:',
  '    if S shares no element with used: add S to P;  used ← used ∪ S',
  '    else skip S',
  'return P',
];

/** Takes sets smallest first, keeping each one that does not clash with those already taken. */
export function solve(input) {
  const sets = setsOf(input);
  const trace = createTrace(1500);
  const order = sets.map((_, i) => i).sort((a, b) => sets[a].length - sets[b].length || a - b);
  const chosen = [];
  const out = [];
  const used = new Set();
  let checks = 0;
  trace.push({ line: 1, ...marks({ notes: Object.fromEntries(order.map((i, k) => [i, `#${k + 1} in order`])) }), list: [], listTitle: 'Used elements', note: `Try the ${sets.length} sets from smallest to largest.` });
  for (const i of order) {
    let clash = null;
    for (const x of sets[i]) {
      checks++;
      if (used.has(x)) {
        clash = x;
        break;
      }
    }
    if (clash === null) {
      chosen.push(i);
      for (const x of sets[i]) used.add(x);
      trace.push({ line: 4, ...marks({ chosen, out, hot: i }), list: [...used].sort((a, b) => a - b), listTitle: 'Used elements', vars: { packed: chosen.length, checks }, note: `${nameOf(input, i)} (size ${sets[i].length}) shares nothing with the packing: take it.` });
    } else {
      out.push(i);
      trace.push({ line: 5, ...marks({ chosen, out, hot: i }), list: [...used].sort((a, b) => a - b), listTitle: 'Used elements', vars: { packed: chosen.length, checks }, note: `${nameOf(input, i)} contains ${clash}, which is already used: skip it.` });
    }
  }
  return {
    chosen,
    summary: { 'Sets packed': chosen.length, 'Element checks': checks },
    trace: trace.finish({ line: 6, ...marks({ chosen, out }), list: chosen.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Packing', vars: { packed: chosen.length, checks }, note: `${chosen.length} disjoint set${chosen.length === 1 ? '' : 's'}.` }),
  };
}
