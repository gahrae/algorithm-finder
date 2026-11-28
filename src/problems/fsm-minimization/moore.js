// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parse, reachable, quotient, marks, blockChips, machineTable } from './dfa.js';

export const meta = { id: 'moore', name: "Moore's partition refinement" };

export const pseudocode = [
  'drop the states that the start state cannot reach',
  'P ← { accepting states, rejecting states }',
  'repeat:',
  '    give each state the signature (its block, block reached on 0, block reached on 1)',
  '    P′ ← group the states by signature',
  '    if P′ has no more blocks than P: stop;  else P ← P′',
  'build one state per block of P',
];

/** Refines the accept/reject split, one round at a time, until a round splits nothing. */
export function solve(input) {
  const dfa = parse(input);
  const trace = createTrace(1500);
  const { order } = reachable(dfa);
  const unreachable = dfa.names.map((_, q) => q).filter((q) => !order.includes(q));
  trace.push({ line: 1, ...marks(dfa, [], { unreachable }), note: unreachable.length ? `${unreachable.length} state${unreachable.length === 1 ? ' is' : 's are'} unreachable and dropped.` : 'Every state is reachable from the start.' });
  let blocks = [order.filter((q) => dfa.accept[q]), order.filter((q) => !dfa.accept[q])].filter((b) => b.length);
  trace.push({ line: 2, ...marks(dfa, blocks, { unreachable }), list: blockChips(dfa, blocks), listTitle: 'Blocks', note: 'Start by separating accepting from rejecting states.' });
  let rounds = 0;
  let lookups = 0;
  for (;;) {
    rounds++;
    const blockOf = new Map();
    blocks.forEach((b, i) => b.forEach((q) => blockOf.set(q, i)));
    const groups = new Map();
    for (const b of blocks)
      for (const q of b) {
        lookups += 2;
        const sig = `${blockOf.get(q)}|${blockOf.get(dfa.next[q][0])}|${blockOf.get(dfa.next[q][1])}`;
        if (!groups.has(sig)) groups.set(sig, []);
        groups.get(sig).push(q);
      }
    const refined = [...groups.values()];
    const split = refined.length > blocks.length;
    trace.push({ line: split ? 5 : 6, ...marks(dfa, refined, { unreachable }), list: blockChips(dfa, refined), listTitle: 'Blocks', vars: { round: rounds, blocks: refined.length, examined: lookups }, note: split ? `Round ${rounds}: states that lead to different blocks are split, giving ${refined.length} blocks.` : `Round ${rounds} splits nothing, so the partition is final.` });
    if (!split) break;
    blocks = refined;
  }
  const res = quotient(dfa, blocks);
  return {
    ...res,
    summary: { 'States before': dfa.names.length, 'States after': blocks.length, Rounds: rounds, 'Transitions examined': lookups },
    trace: trace.finish({ line: 7, ...marks(dfa, blocks, { unreachable }), table: machineTable(res.machine), vars: { rounds, examined: lookups }, note: `${blocks.length} state${blocks.length === 1 ? '' : 's'} after ${rounds} round${rounds === 1 ? '' : 's'}.` }),
  };
}
