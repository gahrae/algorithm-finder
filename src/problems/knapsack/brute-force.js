// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, chosenClasses, label } from './common.js';

export const meta = { id: 'brute-force', name: 'Brute force (every subset)', exact: true };

export const pseudocode = [
  'best ← the empty set',
  'for each of the 2ⁿ subsets S of the items:',
  '    if weight(S) ≤ C and value(S) > value(best): best ← S',
  'return best',
];

export const MAX_ITEMS = 20;

/** Try all 2^n subsets. Exact, but only for small n. */
export function solve({ rows = [], capacity = 0 }) {
  const n = rows.length;
  if (n > MAX_ITEMS) return { error: `${n} items means ${(2 ** n).toLocaleString()} subsets; this demo stops at ${MAX_ITEMS} items.` };
  const trace = createTrace(1500);
  trace.push({ line: 1, note: `${2 ** n} subsets to try.` });
  let best = 0;
  let bestValue = 0;
  const total = 2 ** n;
  for (let mask = 0; mask < total; mask++) {
    let w = 0;
    let v = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) {
      w += rows[i].weight;
      v += rows[i].value;
    }
    const fits = w <= capacity;
    const better = fits && v > bestValue;
    if (better) {
      best = mask;
      bestValue = v;
    }
    if (mask < 300 || better) {
      const s = members(mask, n);
      trace.push({ line: 3, rowClass: chosenClasses(rows, s, Object.fromEntries(s.map((i) => [i, fits ? (better ? 'good' : 'accent') : 'bad']))), vars: { subset: mask + 1, weight: w, value: v, best: bestValue }, note: `{${s.map((i) => label(rows, i)).join(', ')}}: weight ${w}, value ${v}${fits ? (better ? ', the best so far.' : '.') : `, too heavy for ${capacity}.`}` });
    }
  }
  const res = answer(rows, members(best, n), { 'Subsets tried': total }, null);
  res.trace = trace.finish({ line: 4, rowClass: chosenClasses(rows, res.chosen), vars: { value: res.value }, note: `Best of ${total.toLocaleString()} subsets: value ${res.value}.` });
  return res;
}

const members = (mask, n) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));
