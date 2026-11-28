// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { stringsOf, reduce, overlapMatrix, mergeOrder, layout, plain } from './strings.js';

export const meta = { id: 'permutations', name: 'Try every order (exact)', exact: true };

export const MAX_STRINGS = 8;

export const pseudocode = [
  'drop duplicates and strings contained in another string',
  'ov[a][b] ← the largest overlap of the end of a with the start of b   (every pair)',
  'for each order of the strings:',
  '    merge them in that order, each overlapping the previous as much as possible',
  '    keep the shortest result so far',
  'return the shortest',
];

/** Every order of the strings, merged with maximal overlaps; the shortest wins. */
export function solve(input) {
  const strs = reduce(stringsOf(input));
  const n = strs.length;
  if (n > MAX_STRINGS) return { error: `Trying all ${n}! orders is too slow; this page stops at ${MAX_STRINGS} strings.` };
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  trace.push({ line: 1, rows: plain(strs), list: strs.map((s) => ({ text: s })), listTitle: 'Strings', note: `${n} strings to order.` });
  const ov = overlapMatrix(strs, counter);
  trace.push({ line: 2, rows: plain(strs), table: { title: 'Overlaps (row string, then column string)', rows: strs, cols: strs, cells: ov.map((r, i) => r.map((v, j) => (i === j ? '–' : v))) }, vars: { comparisons: counter.comparisons }, note: 'Work out every pairwise overlap once.' });
  let best = null;
  let tried = 0;
  const order = [];
  const used = new Array(n).fill(false);
  function extend() {
    if (order.length === n) {
      tried++;
      const m = mergeOrder(strs, order, ov);
      if (!best || m.text.length < best.text.length) {
        best = { ...m, order: [...order] };
        trace.push({ line: 5, rows: layout(m.text, order.map((i, k) => ({ s: strs[i], at: m.starts[k] }))), vars: { tried, best: m.text.length }, note: `Order ${order.map((i) => strs[i]).join(', ')} gives length ${m.text.length}, the best so far.` });
      }
      return;
    }
    for (let i = 0; i < n; i++)
      if (!used[i]) {
        used[i] = true;
        order.push(i);
        extend();
        order.pop();
        used[i] = false;
      }
  }
  extend();
  const superstring = best?.text ?? '';
  return {
    superstring,
    summary: { Length: superstring.length, 'Orders tried': tried, 'Character comparisons': counter.comparisons },
    trace: trace.finish({ line: 6, rows: best ? layout(superstring, best.order.map((i, k) => ({ s: strs[i], at: best.starts[k] }))) : undefined, vars: { tried, length: superstring.length }, note: `Shortest superstring: length ${superstring.length}, after trying ${tried} orders.` }),
  };
}
