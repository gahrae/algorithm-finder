// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { stringsOf, reduce, overlapMatrix, mergeOrder, layout, plain } from './strings.js';

export const meta = { id: 'subset-dp', name: 'Dynamic programming over subsets (exact)', exact: true };

export const MAX_STRINGS = 14;

export const pseudocode = [
  'drop duplicates and strings contained in another;  ov[a][b] ← overlap of a then b',
  'best[{j}][j] ← 0 for every string j',
  'for each set S of strings, smallest first, and each j in S:',
  '    best[S][j] ← max over i in S − {j} of best[S − {j}][i] + ov[i][j]',
  'the answer ends at the j with the largest best[all][j]',
  'walk back through the choices to get the order, and merge it',
];

/**
 * best[S][j] is the largest total overlap of an order of the strings in S
 * that ends with j. Like Held–Karp for the travelling salesman, it reuses
 * answers for smaller sets instead of trying every order.
 */
export function solve(input) {
  const strs = reduce(stringsOf(input));
  const n = strs.length;
  if (n > MAX_STRINGS) return { error: `The table has 2ⁿ rows; this page stops at ${MAX_STRINGS} strings.` };
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  const ov = overlapMatrix(strs, counter);
  trace.push({ line: 1, rows: plain(strs), list: strs.map((s) => ({ text: s })), listTitle: 'Strings', vars: { comparisons: counter.comparisons }, note: `${n} strings; every pairwise overlap worked out once.` });
  if (!n) return { superstring: '', summary: { Length: 0, 'Table entries': 0, 'Character comparisons': 0 }, trace: trace.finish({ line: 6, note: 'No strings: the empty string will do.' }) };
  const FULL = (1 << n) - 1;
  const best = Array.from({ length: 1 << n }, () => new Array(n).fill(-1));
  const from = Array.from({ length: 1 << n }, () => new Array(n).fill(-1));
  for (let j = 0; j < n; j++) best[1 << j][j] = 0;
  let entries = n;
  trace.push({ line: 2, rows: plain(strs), vars: { entries }, note: 'A single string has no overlap with anything yet.' });
  const bits = (m) => m.toString(2).split('').filter((c) => c === '1').length;
  const masks = Array.from({ length: FULL }, (_, k) => k + 1).sort((a, b) => bits(a) - bits(b) || a - b);
  let lastSize = 1;
  for (const S of masks) {
    const size = bits(S);
    if (size === 1) continue;
    if (size !== lastSize) {
      trace.push({ line: 3, rows: plain(strs), vars: { 'set size': size, entries }, note: `Now sets of ${size} strings, built from the sets of ${size - 1}.` });
      lastSize = size;
    }
    for (let j = 0; j < n; j++) {
      if (!(S & (1 << j))) continue;
      const R = S ^ (1 << j);
      for (let i = 0; i < n; i++) {
        if (!(R & (1 << i)) || best[R][i] < 0) continue;
        const v = best[R][i] + ov[i][j];
        if (v > best[S][j]) {
          best[S][j] = v;
          from[S][j] = i;
        }
      }
      entries++;
    }
  }
  let end = 0;
  for (let j = 1; j < n; j++) if (best[FULL][j] > best[FULL][end]) end = j;
  trace.push({ line: 5, rows: plain(strs), vars: { 'total overlap': best[FULL][end], entries }, note: `The best order ends with ${strs[end]} and shares ${best[FULL][end]} characters in all.` });
  const order = [];
  for (let S = FULL, j = end; j >= 0; ) {
    order.unshift(j);
    const i = from[S][j];
    S ^= 1 << j;
    j = i;
  }
  const m = mergeOrder(strs, order, ov);
  return {
    superstring: m.text,
    summary: { Length: m.text.length, 'Table entries': entries, 'Character comparisons': counter.comparisons },
    trace: trace.finish({ line: 6, rows: layout(m.text, order.map((i, k) => ({ s: strs[i], at: m.starts[k] }))), vars: { length: m.text.length, entries }, note: `Shortest superstring: length ${m.text.length}.` }),
  };
}
