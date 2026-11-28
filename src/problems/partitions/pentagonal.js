// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { badN, MAX_COUNT } from './common.js';

export const meta = { id: 'pentagonal', name: "Euler's pentagonal number recurrence" };

export const pseudocode = [
  'p[0] ← 1',
  'for m ← 1 to n:',
  '    p[m] ← 0; j ← 1',
  '    while j(3j − 1)/2 ≤ m:',
  '        sign ← + if j is odd, − if j is even',
  '        p[m] ← p[m] + sign · (p[m − j(3j − 1)/2] + p[m − j(3j + 1)/2])   (p of a negative number is 0)',
  '        j ← j + 1',
  'return p[n]',
];

/**
 * Euler's recurrence p(m) = p(m − 1) + p(m − 2) − p(m − 5) − p(m − 7) + …,
 * whose offsets are the generalised pentagonal numbers. Only about √m
 * terms are non-zero, so it needs O(n√n) additions.
 */
export function solve({ n }) {
  const bad = badN(n, MAX_COUNT);
  if (bad) return { error: bad };
  const trace = createTrace(1500);
  const p = new Array(n + 1).fill(0);
  p[0] = 1;
  let additions = 0;
  trace.push({ line: 1, value: 'p(0) = 1', list: [{ text: 'p(0) = 1', cls: 'good' }], listTitle: 'values so far', note: 'The empty sum is the one partition of 0.', vars: { additions } });
  for (let m = 1; m <= n; m++) {
    let total = 0;
    const terms = [];
    for (let j = 1; (j * (3 * j - 1)) / 2 <= m; j++) {
      const sign = j % 2 === 1 ? 1 : -1;
      for (const g of [(j * (3 * j - 1)) / 2, (j * (3 * j + 1)) / 2]) {
        if (g > m) continue;
        total += sign * p[m - g];
        additions++;
        terms.push(`${sign > 0 ? '+' : '−'} p(${m - g})`);
      }
    }
    p[m] = total;
    trace.push({
      line: 6,
      value: `p(${m}) = ${total.toLocaleString('en-US')}`,
      caption: `p(${m}) = ${terms.join(' ').replace(/^\+ /, '')}`,
      list: p.slice(Math.max(0, m - 11), m + 1).map((v, i) => ({ text: `p(${Math.max(0, m - 11) + i}) = ${v.toLocaleString('en-US')}`, cls: Math.max(0, m - 11) + i === m ? 'hot' : undefined })),
      listTitle: 'latest values',
      note: `${terms.length} term${terms.length === 1 ? '' : 's'}: the offsets are the pentagonal numbers 1, 2, 5, 7, 12, 15, … up to ${m}.`,
      vars: { m, additions },
    });
  }
  return {
    count: p[n],
    summary: { Partitions: p[n], Additions: additions },
    stats: { additions },
    trace: trace.finish({ line: 8, value: `p(${n}) = ${p[n].toLocaleString('en-US')}`, note: `p(${n}) = ${p[n].toLocaleString('en-US')}, after ${additions} additions and subtractions.`, vars: { additions } }),
  };
}
