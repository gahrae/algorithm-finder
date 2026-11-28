// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, nameOf, marks } from '../set-cover/sets.js';

export const meta = { id: 'exact', name: 'Exact search (branch and bound)', exact: true };

export const MAX_SETS = 30;

export const pseudocode = [
  'best ← empty',
  'search(i, P, used):   (decide sets i, i+1, … in turn)',
  '    if |P| + (number of sets from i on) ≤ |best|: return   (cannot beat best)',
  '    if i = m: best ← P;  return',
  '    if S_i shares no element with used: search(i + 1, P + S_i, used ∪ S_i)',
  '    search(i + 1, P, used)   (leave S_i out)',
  'search(0, empty, empty);  return best',
];

/** Include-or-exclude search over the sets, cut off when it cannot beat the best packing found. */
export function solve(input) {
  const sets = setsOf(input);
  const m = sets.length;
  if (m > MAX_SETS) return { error: `Exact search is exponential; this page stops at ${MAX_SETS} sets.` };
  const trace = createTrace(1500);
  let best = [];
  let nodes = 0;
  trace.push({ line: 1, ...marks(), note: `Decide, for each of the ${m} sets in turn, whether to take it.` });

  function search(i, P, used) {
    nodes++;
    if (P.length + (m - i) <= best.length) {
      if (i < m) trace.push({ line: 3, ...marks({ chosen: P, hot: i }), vars: { i: i + 1, packed: P.length, best: best.length, nodes }, note: `Even taking every remaining set gives at most ${P.length + m - i}: cannot beat ${best.length}.` });
      return;
    }
    if (i === m) {
      best = [...P];
      trace.push({ line: 4, ...marks({ chosen: P }), vars: { best: best.length, nodes }, note: `New best packing: ${best.length} set${best.length === 1 ? '' : 's'}.` });
      return;
    }
    if (!sets[i].some((x) => used.has(x))) {
      trace.push({ line: 5, ...marks({ chosen: [...P, i], hot: i }), vars: { i: i + 1, packed: P.length + 1, best: best.length, nodes }, note: `Try taking ${nameOf(input, i)}.` });
      search(i + 1, [...P, i], new Set([...used, ...sets[i]]));
    }
    trace.push({ line: 6, ...marks({ chosen: P, out: [i] }), vars: { i: i + 1, packed: P.length, best: best.length, nodes }, note: `Try leaving ${nameOf(input, i)} out.` });
    search(i + 1, P, used);
  }
  search(0, [], new Set());
  return {
    chosen: best,
    summary: { 'Sets packed': best.length, 'Search nodes': nodes },
    trace: trace.finish({ line: 7, ...marks({ chosen: best }), list: best.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Packing', vars: { best: best.length, nodes }, note: `Largest packing: ${best.length} set${best.length === 1 ? '' : 's'}, after ${nodes} search nodes.` }),
  };
}
