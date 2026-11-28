// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, badN, MAX_LIST } from './common.js';

export const meta = { id: 'ascending', name: 'Ascending compositions (smallest parts first)' };

export const pseudocode = [
  'a ← [0, n]; k ← 1   (a[0] = 0 is a starting placeholder)',
  'while k > 0:',
  '    y ← a[k] − 1; k ← k − 1; x ← a[k] + 1',
  '    while x ≤ y: a[k] ← x; y ← y − x; k ← k + 1',
  '    a[k] ← x + y',
  '    output a[0..k]',
];

/**
 * Kelleher and O'Sullivan's RuleAsc: partitions as non-decreasing lists,
 * in lexicographic order from 1 + 1 + … + 1 to n. Each step reads two
 * array entries, so the work per partition is constant on average.
 */
export function solve({ n }) {
  const bad = badN(n, MAX_LIST);
  if (bad) return { error: bad };
  const g = makeGen(n);
  if (n === 0) {
    g.visit([], { line: 6, note: 'The only partition of 0 is the empty sum.' });
    return g.result(6, 'p(0) = 1.');
  }
  const a = new Array(n + 1).fill(0);
  const read = (i) => {
    g.stats.reads++;
    return a[i];
  };
  const write = (i, v) => {
    g.stats.writes++;
    a[i] = v;
  };
  a[0] = 0; // initialisation, not counted
  a[1] = n;
  let k = 1;
  while (k !== 0) {
    let y = read(k) - 1;
    k--;
    const x0 = read(k) + 1;
    let x = x0;
    const from = k;
    while (x <= y) {
      write(k, x);
      y -= x;
      k++;
    }
    write(k, x + y);
    const hot = Array.from({ length: k - from + 1 }, (_, i) => from + i);
    g.visit(a.slice(0, k + 1), { line: 6, hot, note: `Raise the second-to-last part to ${x0} and spread the rest in the smallest way: parts of ${x0}, then the remainder.` });
  }
  return g.result(2, `Reached the single part ${n}: all ${g.partitions.length} partitions listed.`);
}
