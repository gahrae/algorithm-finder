// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, nameOf, marks } from '../set-cover/sets.js';

export const meta = { id: 'fewest-conflicts', name: 'Greedy, fewest conflicts first' };

export const pseudocode = [
  'conflicts(S) ← the remaining sets that share an element with S',
  'P ← empty;  R ← all sets',
  'while R is not empty:',
  '    S ← the set in R with the fewest conflicts among R',
  '    add S to P;  remove S and every set that clashes with it from R',
  'return P',
];

const clash = (a, b) => a.some((x) => b.includes(x));

/**
 * Minimum-degree greedy on the conflict graph: take the set that rules out
 * the fewest others, then drop the ones it rules out.
 */
export function solve(input) {
  const sets = setsOf(input);
  const trace = createTrace(1500);
  const m = sets.length;
  let checks = 0;
  const adj = sets.map(() => []);
  for (let i = 0; i < m; i++)
    for (let j = i + 1; j < m; j++) {
      checks++;
      if (clash(sets[i], sets[j])) {
        adj[i].push(j);
        adj[j].push(i);
      }
    }
  const remaining = new Set(sets.map((_, i) => i));
  const chosen = [];
  const out = [];
  const degree = (i) => adj[i].filter((j) => remaining.has(j)).length;
  trace.push({ line: 1, ...marks({ notes: Object.fromEntries(sets.map((_, i) => [i, `${adj[i].length} conflicts`])) }), vars: { checks }, note: 'Count, for each set, how many other sets it shares an element with.' });
  while (remaining.size) {
    let best = -1;
    for (const i of remaining) if (best < 0 || degree(i) < degree(best)) best = i;
    const notes = Object.fromEntries([...remaining].map((i) => [i, `${degree(i)} conflicts`]));
    trace.push({ line: 4, ...marks({ chosen, out, hot: best, notes }), vars: { packed: chosen.length, left: remaining.size }, note: `${nameOf(input, best)} clashes with only ${degree(best)} remaining set${degree(best) === 1 ? '' : 's'}.` });
    chosen.push(best);
    remaining.delete(best);
    const dropped = adj[best].filter((j) => remaining.has(j));
    for (const j of dropped) {
      remaining.delete(j);
      out.push(j);
    }
    trace.push({ line: 5, ...marks({ chosen, out }), vars: { packed: chosen.length, left: remaining.size }, note: dropped.length ? `Take it, and rule out ${dropped.map((j) => nameOf(input, j)).join(', ')}.` : 'Take it; it rules nothing out.' });
  }
  return {
    chosen,
    summary: { 'Sets packed': chosen.length, 'Pair checks': checks },
    trace: trace.finish({ line: 6, ...marks({ chosen, out }), list: chosen.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Packing', vars: { packed: chosen.length }, note: `${chosen.length} disjoint set${chosen.length === 1 ? '' : 's'}.` }),
  };
}
