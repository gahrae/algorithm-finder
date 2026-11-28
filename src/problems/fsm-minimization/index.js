// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The finite state machine minimization problem's code: algorithms (display
// order), input kind, example inputs and checks.
import * as moore from './moore.js';
import * as hopcroft from './hopcroft.js';
import * as brzozowski from './brzozowski.js';
import { parse, reachable, runs, SIGMA } from './dfa.js';

export const algorithms = [moore, hopcroft, brzozowski];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['moore', 'hopcroft'];
export const options = {
  columns: [
    { key: 'state', label: 'State', type: 'text' },
    { key: 'accept', label: 'Accepting (yes/no)', type: 'text' },
    { key: 'on0', label: 'On 0', type: 'text' },
    { key: 'on1', label: 'On 1', type: 'text' },
  ],
  maxRows: 40,
  validate(input) {
    const names = input.rows.map((r) => String(r.state).trim());
    const dup = names.find((n, i) => names.indexOf(n) !== i);
    if (dup) return `State ${dup} is listed twice.`;
    for (const r of input.rows) for (const t of [r.on0, r.on1]) if (String(t).trim() && !names.includes(String(t).trim())) return `State ${t} is not in the table.`;
    return null;
  },
  hint: 'One state per line: name, accepting (yes or no), the state reached on 0, the state reached on 1. The first line is the start state. Leave a target blank to send it to a rejecting dead state. The note column shows which block each state is in.',
};

export const edgeCases = () => [
  { name: 'no states', input: { rows: [] } },
  { name: 'one accepting state', input: { rows: [{ state: 'A', accept: 'yes', on0: 'A', on1: 'A' }] } },
  { name: 'blank targets (dead state)', input: { rows: [{ state: 'A', accept: 'yes', on0: '', on1: 'B' }, { state: 'B', accept: 'no', on0: 'A', on1: '' }] } },
  { name: 'all states accepting', input: { rows: [{ state: 'A', accept: 'yes', on0: 'B', on1: 'A' }, { state: 'B', accept: 'yes', on0: 'A', on1: 'B' }] } },
];

const words = (maxLen) => {
  const out = [''];
  for (let k = 0; k < out.length; k++) if (out[k].length < maxLen) for (const c of SIGMA) out.push(out[k] + c);
  return out;
};

/** Number of states in the smallest machine, by brute force: reachable states told apart by some short word. */
export function minimalSize(input) {
  const dfa = parse(input);
  const { order } = reachable(dfa);
  const probe = words(Math.max(1, order.length));
  const classes = new Set(order.map((q) => probe.map((w) => (runs(dfa, w, q) ? 1 : 0)).join('')));
  return classes.size;
}

/**
 * null if res is the minimal machine: its blocks split the reachable states,
 * every block behaves consistently, it accepts the same strings up to length 8,
 * and it has as few states as possible.
 */
export function validate(input, res) {
  const dfa = parse(input);
  const { order } = reachable(dfa);
  const m = res.machine;
  const blocks = res.blocks ?? [];
  if (!m) return 'no machine returned';
  const flat = blocks.flat();
  const want = order.map((q) => dfa.names[q]);
  if (flat.length !== want.length || [...want].sort().join() !== [...flat].sort().join()) return 'blocks must contain each reachable state exactly once';
  if (m.states.length !== blocks.length) return 'one state per block';
  if (!order.length) return null;
  const idx = new Map(dfa.names.map((n, q) => [n, q]));
  const blockOf = new Map();
  blocks.forEach((b, i) => b.forEach((n) => blockOf.set(idx.get(n), i)));
  if (m.start !== blockOf.get(dfa.start)) return 'the start state is in the wrong block';
  for (const [i, b] of blocks.entries())
    for (const n of b) {
      const q = idx.get(n);
      if (dfa.accept[q] !== m.accept[i]) return `block ${i + 1} mixes accepting and rejecting states`;
      for (let c = 0; c < 2; c++) if (blockOf.get(dfa.next[q][c]) !== m.next[i][c]) return `${n} on ${c} leaves block ${i + 1} for the wrong block`;
    }
  for (const w of words(8)) if (runs(dfa, w) !== runs(m, w)) return `the machines disagree on "${w}"`;
  const best = minimalSize(input);
  if (m.states.length !== best) return `${m.states.length} states, but the minimum is ${best}`;
  if (res.summary?.['States after'] !== m.states.length) return 'reported state count differs from the machine';
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Not minimal or not equivalent' } : { ok: true, text: 'Minimal, same strings' };
}

export function resultsNote(input) {
  const dfa = parse(input);
  const { order } = reachable(dfa);
  return `${dfa.names.length} states, ${order.length} reachable from the start. The check runs both machines on all ${2 ** 9 - 1} strings of length 0 to 8.`;
}
