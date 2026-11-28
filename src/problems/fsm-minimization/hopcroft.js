// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parse, reachable, quotient, marks, blockChips, machineTable, label } from './dfa.js';

export const meta = { id: 'hopcroft', name: "Hopcroft's algorithm" };

export const pseudocode = [
  'drop unreachable states;  P ← { accepting, rejecting };  W ← the same blocks (to-do list)',
  'while W is not empty:',
  '    take a block A out of W',
  '    for each symbol c:',
  '        X ← the states whose c-transition lands in A',
  '        for each block Y of P that X cuts into two non-empty parts:',
  '            replace Y in P by Y ∩ X and Y − X',
  '            if Y is in W: replace it there by both parts;  else add the smaller part to W',
  'build one state per block of P',
];

/**
 * Splits blocks using "which states lead into block A on symbol c", and
 * only queues the smaller half of each split, which gives O(n s log n).
 */
export function solve(input) {
  const dfa = parse(input);
  const trace = createTrace(1500);
  const { order } = reachable(dfa);
  const inR = new Set(order);
  const unreachable = dfa.names.map((_, q) => q).filter((q) => !inR.has(q));
  // Predecessors among reachable states, per symbol.
  const pred = dfa.names.map(() => [[], []]);
  for (const q of order) for (let c = 0; c < 2; c++) pred[dfa.next[q][c]][c].push(q);
  let P = [order.filter((q) => dfa.accept[q]), order.filter((q) => !dfa.accept[q])].filter((b) => b.length);
  let W = P.map((b) => [...b]);
  const key = (b) => [...b].sort((x, y) => x - y).join(',');
  let splits = 0;
  let scanned = 0;
  trace.push({ line: 1, ...marks(dfa, P, { unreachable }), list: blockChips(dfa, P), listTitle: 'Blocks', note: 'Separate accepting from rejecting states; both blocks go on the to-do list.' });
  while (W.length) {
    const A = W.shift();
    const inA = new Set(A);
    trace.push({ line: 3, ...marks(dfa, P, { unreachable, hot: A }), list: W.map((b) => label(dfa, b)), listTitle: 'To-do list W', vars: { splits, examined: scanned }, note: `Use ${label(dfa, A)} as the splitter.` });
    for (let c = 0; c < 2; c++) {
      const X = new Set();
      for (const t of inA) for (const q of pred[t][c]) {
        scanned++;
        X.add(q);
      }
      if (!X.size) continue;
      const nextP = [];
      for (const Y of P) {
        const inside = Y.filter((q) => X.has(q));
        const outside = Y.filter((q) => !X.has(q));
        if (!inside.length || !outside.length) {
          nextP.push(Y);
          continue;
        }
        splits++;
        nextP.push(inside, outside);
        const k = W.findIndex((b) => key(b) === key(Y));
        if (k >= 0) W.splice(k, 1, inside, outside);
        else W.push(inside.length <= outside.length ? inside : outside);
        trace.push({ line: 7, ...marks(dfa, [...nextP, ...P.slice(P.indexOf(Y) + 1)], { unreachable, hot: inside }), list: W.map((b) => label(dfa, b)), listTitle: 'To-do list W', vars: { symbol: c, splits, examined: scanned }, note: `On ${c}, ${label(dfa, inside)} lead into ${label(dfa, A)} and ${label(dfa, outside)} do not: split ${label(dfa, Y)}.` });
      }
      P = nextP;
    }
  }
  const res = quotient(dfa, P);
  return {
    ...res,
    summary: { 'States before': dfa.names.length, 'States after': P.length, Splits: splits, 'Transitions examined': scanned },
    trace: trace.finish({ line: 9, ...marks(dfa, P, { unreachable }), table: machineTable(res.machine), vars: { splits, examined: scanned }, note: `To-do list empty: ${P.length} state${P.length === 1 ? '' : 's'} after ${splits} split${splits === 1 ? '' : 's'}.` }),
  };
}
