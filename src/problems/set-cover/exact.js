// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, universeOf, nameOf, marks, chips } from './sets.js';

export const meta = { id: 'exact', name: 'Exact search (branch and bound)', exact: true };

export const MAX_SETS = 30;

export const pseudocode = [
  'best ← every set   (a cover that always works)',
  'search(C, uncovered):',
  '    if nothing is uncovered: if |C| < |best|, best ← C;  return',
  '    if |C| + 1 ≥ |best|: return   (cannot beat best)',
  '    e ← the uncovered element held by the fewest sets',
  '    for each set S that contains e: search(C + S, uncovered − S)',
  'search(empty, U);  return best',
];

/**
 * Some set in every cover holds element e, so branch on which one. Prune any
 * branch that cannot beat the best cover found so far.
 */
export function solve(input) {
  const sets = setsOf(input);
  if (sets.length > MAX_SETS) return { error: `Exact search is exponential; this page stops at ${MAX_SETS} sets.` };
  const U = universeOf(sets);
  const trace = createTrace(1500);
  const holders = new Map(U.map((x) => [x, sets.map((s, i) => (s.includes(x) ? i : -1)).filter((i) => i >= 0)]));
  let best = sets.map((_, i) => i).filter((i) => sets[i].length);
  let nodes = 0;
  trace.push({ line: 1, ...marks({ chosen: best }), list: chips(U), listTitle: 'Uncovered', note: `Start with a cover that uses all ${best.length} non-empty sets.` });

  function search(C, uncovered) {
    nodes++;
    if (!uncovered.size) {
      if (C.length < best.length) {
        best = [...C];
        trace.push({ line: 3, ...marks({ chosen: C }), list: [], listTitle: 'Uncovered', vars: { best: best.length, nodes }, note: `New best cover: ${C.length} set${C.length === 1 ? '' : 's'}.` });
      }
      return;
    }
    if (C.length + 1 >= best.length) {
      trace.push({ line: 4, ...marks({ chosen: C }), list: chips([...uncovered], 'muted'), listTitle: 'Uncovered', vars: { best: best.length, nodes }, note: `Already ${C.length} set${C.length === 1 ? '' : 's'} with elements left: cannot beat ${best.length}.` });
      return;
    }
    let e = null;
    for (const x of uncovered) if (e === null || holders.get(x).length < holders.get(e).length) e = x;
    const options = holders.get(e);
    trace.push({ line: 5, ...marks({ chosen: C, notes: Object.fromEntries(options.map((i) => [i, `holds ${e}`])) }), list: [...uncovered].map((x) => ({ text: x, cls: x === e ? 'hot' : undefined })), listTitle: 'Uncovered', vars: { depth: C.length, best: best.length, nodes }, note: `Element ${e} is in only ${options.length} set${options.length === 1 ? '' : 's'}; try each.` });
    for (const i of options) {
      const next = new Set(uncovered);
      for (const x of sets[i]) next.delete(x);
      search([...C, i], next);
    }
  }
  search([], new Set(U));
  return {
    chosen: best,
    summary: { 'Sets chosen': best.length, 'Search nodes': nodes },
    trace: trace.finish({ line: 7, ...marks({ chosen: best }), list: best.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Cover', vars: { best: best.length, nodes }, note: `Smallest cover: ${best.length} set${best.length === 1 ? '' : 's'}, after ${nodes} search nodes.` }),
  };
}
