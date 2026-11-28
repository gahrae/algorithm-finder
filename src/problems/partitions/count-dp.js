// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { badN, MAX_COUNT } from './common.js';

export const meta = { id: 'count-dp', name: 'Count by largest part (dynamic programming)' };

export const pseudocode = [
  'P[0] ← 1; P[m] ← 0 for m = 1 … n',
  'for k ← 1 to n:   (now allow parts of size k)',
  '    for m ← k to n:',
  '        P[m] ← P[m] + P[m − k]',
  'return P[n]',
];

/**
 * Counts partitions without listing them. After round k, P[m] is the number
 * of partitions of m with every part at most k, using the recurrence
 * p_k(m) = p_(k−1)(m) + p_k(m − k).
 */
export function solve({ n }) {
  const bad = badN(n, MAX_COUNT);
  if (bad) return { error: bad };
  const trace = createTrace(1500);
  const P = new Array(n + 1).fill(0);
  P[0] = 1;
  let additions = 0;
  const cols = Array.from({ length: n + 1 }, (_, m) => m);
  const snapshot = (k, hot) => ({ title: k ? `P[m] = partitions of m into parts of size at most ${k}` : 'P[m] before any part sizes are allowed', rows: ['P[m]'], cols, cells: [[...P]], marks: Object.fromEntries(hot.map((m) => [`0,${m}`, 'hot'])) });
  trace.push({ line: 1, value: `P[${n}] = ${P[n]}`, table: snapshot(0, [0]), note: 'Only the empty sum: one partition of 0, none of anything else yet.', vars: { additions } });
  for (let k = 1; k <= n; k++) {
    const changed = [];
    for (let m = k; m <= n; m++) {
      P[m] += P[m - k];
      additions++;
      changed.push(m);
    }
    trace.push({ line: 4, value: `P[${n}] = ${P[n].toLocaleString('en-US')}`, caption: `partitions of ${n} with parts at most ${k}`, table: snapshot(k, changed), note: `Allow parts of size ${k}: each P[m] gains the partitions that use at least one ${k}, which are counted by P[m − ${k}].`, vars: { k, additions } });
  }
  return {
    count: P[n],
    summary: { Partitions: P[n], Additions: additions },
    stats: { additions },
    trace: trace.finish({ line: 5, value: `p(${n}) = ${P[n].toLocaleString('en-US')}`, table: snapshot(n, [n]), note: `p(${n}) = ${P[n].toLocaleString('en-US')}, after ${additions} additions.`, vars: { additions } }),
  };
}
