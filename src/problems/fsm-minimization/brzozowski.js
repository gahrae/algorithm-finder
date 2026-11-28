// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parse, reachable, quotient, marks, machineTable } from './dfa.js';

export const meta = { id: 'brzozowski', name: "Brzozowski's double reversal" };

export const pseudocode = [
  'M ← the machine with unreachable states dropped',
  'reverse every arrow of M; the accepting states become the starts, the start becomes accepting',
  'D₁ ← subset construction on that, keeping only reachable subsets',
  'reverse every arrow of D₁ in the same way',
  'D₂ ← subset construction again, keeping only reachable subsets',
  'return D₂   (it is the minimal machine)',
];

const MAX_SUBSETS = 5000;

/**
 * Subset construction on the reversal of a DFA given as { size, next, starts, finals }.
 * Returns a DFA whose states are sets (sorted arrays) of the original states.
 */
function reverseDeterminize(m, budget) {
  const preds = Array.from({ length: m.size }, () => [[], []]);
  for (let q = 0; q < m.size; q++) for (let c = 0; c < 2; c++) preds[m.next[q][c]][c].push(q);
  const key = (s) => s.join(',');
  const startSet = [...m.finals].sort((a, b) => a - b);
  const sets = [startSet];
  const index = new Map([[key(startSet), 0]]);
  const next = [];
  for (let k = 0; k < sets.length; k++) {
    if (sets.length > budget) return null;
    next.push([0, 1].map((c) => {
      const t = [...new Set(sets[k].flatMap((q) => preds[q][c]))].sort((a, b) => a - b);
      if (!index.has(key(t))) {
        index.set(key(t), sets.length);
        sets.push(t);
      }
      return index.get(key(t));
    }));
  }
  const accept = sets.map((s) => s.some((q) => m.starts.includes(q)));
  return { sets, next, accept, size: sets.length, starts: [0], finals: sets.map((_, i) => i).filter((i) => accept[i]) };
}

/** Reverse and determinize twice; the result is the minimal machine. */
export function solve(input) {
  const dfa = parse(input);
  const trace = createTrace(1500);
  const { order, word } = reachable(dfa);
  const unreachable = dfa.names.map((_, q) => q).filter((q) => !order.includes(q));
  trace.push({ line: 1, ...marks(dfa, [], { unreachable }), note: unreachable.length ? `${unreachable.length} unreachable state${unreachable.length === 1 ? '' : 's'} dropped.` : 'Every state is reachable from the start.' });
  if (!order.length) {
    const res = quotient(dfa, []);
    return { ...res, summary: { 'States before': 0, 'States after': 0, 'Subsets built': 0 }, trace: trace.finish({ line: 6, note: 'An empty machine has nothing to minimize.' }) };
  }
  // M as a compact DFA over reachable states only.
  const pos = new Map(order.map((q, i) => [q, i]));
  const M = { size: order.length, next: order.map((q) => dfa.next[q].map((t) => pos.get(t))), starts: [0], finals: order.map((q, i) => (dfa.accept[q] ? i : -1)).filter((i) => i >= 0) };
  const name = (i) => dfa.names[order[i]];
  trace.push({ line: 2, ...marks(dfa, [], { unreachable }), list: M.finals.map(name), listTitle: 'Starts of the reversed machine', note: 'Reversing the arrows gives a machine for the reversed strings; it may have several starts and is not deterministic.' });
  const D1 = reverseDeterminize(M, MAX_SUBSETS);
  if (!D1) return { error: `The middle machine passed ${MAX_SUBSETS} subsets; this page stops there.` };
  const setName = (s, nm) => `{${s.map(nm).join(',')}}`;
  trace.push({
    line: 3,
    ...marks(dfa, [], { unreachable }),
    table: { title: `D₁: ${D1.size} subsets of M's states`, rows: D1.sets.map((_, i) => `R${i + 1}`), cols: ['states of M', 'accept', 'on 0', 'on 1'], cells: D1.sets.map((s, i) => [setName(s, name), D1.accept[i] ? 'yes' : 'no', `R${D1.next[i][0] + 1}`, `R${D1.next[i][1] + 1}`]) },
    vars: { 'D₁ states': D1.size },
    note: `Determinizing the reversal gives ${D1.size} subset${D1.size === 1 ? '' : 's'}, a machine for the reversed language.`,
  });
  trace.push({ line: 4, ...marks(dfa, [], { unreachable }), list: D1.finals.map((i) => `R${i + 1}`), listTitle: 'Starts of reversed D₁', note: 'Reverse again: the accepting subsets of D₁ become the starts.' });
  const D2 = reverseDeterminize(D1, MAX_SUBSETS);
  if (!D2) return { error: `The final machine passed ${MAX_SUBSETS} subsets; this page stops there.` };
  // Map every original state to the D2 state reached by a word that reaches it.
  const d2 = { start: 0, next: D2.next, accept: D2.accept };
  const stateOf = (w) => {
    let s = 0;
    for (const ch of w) s = d2.next[s][ch === '1' ? 1 : 0];
    return s;
  };
  const groups = D2.sets.map(() => []);
  for (const q of order) groups[stateOf(word.get(q))].push(q);
  const blocks = groups.filter((g) => g.length);
  const res = quotient(dfa, blocks);
  const built = D1.size + D2.size;
  return {
    ...res,
    summary: { 'States before': dfa.names.length, 'States after': D2.size, 'Subsets built': built, 'Largest middle machine': D1.size },
    trace: trace.finish({ line: 6, ...marks(dfa, blocks, { unreachable }), table: machineTable(res.machine), vars: { 'D₁ states': D1.size, 'D₂ states': D2.size }, note: `D₂ has ${D2.size} state${D2.size === 1 ? '' : 's'}, the minimum. Rows are labelled with the original states each one stands for.` }),
  };
}

