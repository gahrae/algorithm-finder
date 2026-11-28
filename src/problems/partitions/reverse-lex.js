// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, badN, MAX_LIST } from './common.js';

export const meta = { id: 'reverse-lex', name: 'Reverse lexicographic (largest parts first)' };

export const pseudocode = [
  'd ← [n]; output d',
  'while d is not all 1s:',
  '    drop the trailing 1s, counting them in r',
  '    m ← the last part, now greater than 1; replace it by m − 1 and add 1 to r',
  '    while r > m − 1: append m − 1; r ← r − (m − 1)',
  '    append r; output d',
];

/**
 * Partitions as non-increasing lists, from n down to 1 + 1 + … + 1. This is
 * the direct form of the succession rule that Kelleher and O'Sullivan call
 * RuleDesc; reads and writes of the array are counted as in their paper.
 */
export function solve({ n }) {
  const bad = badN(n, MAX_LIST);
  if (bad) return { error: bad };
  const g = makeGen(n);
  if (n === 0) {
    g.visit([], { line: 1, note: 'The only partition of 0 is the empty sum.' });
    return g.result(1, 'p(0) = 1.');
  }
  const d = new Array(n + 1).fill(0); // d[1..k] holds the parts
  const read = (i) => {
    g.stats.reads++;
    return d[i];
  };
  const write = (i, v) => {
    g.stats.writes++;
    d[i] = v;
  };
  d[1] = n; // initialisation, not counted
  let k = 1;
  g.visit(d.slice(1, k + 1), { line: 1, hot: [0], note: `Start with the single part ${n}.` });
  while (k !== n) {
    const last = k;
    let m = read(k);
    while (m === 1) {
      k--;
      m = read(k);
    }
    let rest = m + last - k; // the part m plus the trailing 1s
    m--;
    const from = k;
    while (m < rest) {
      write(k, m);
      rest -= m;
      k++;
    }
    write(k, rest);
    const hot = Array.from({ length: k - from + 1 }, (_, i) => from - 1 + i);
    g.visit(d.slice(1, k + 1), { line: 6, hot, note: `The last part above 1 was ${m + 1}: lower it to ${m} and refill the tail with parts no larger than ${m}.` });
  }
  return g.result(2, `Reached 1 + 1 + … + 1: all ${g.partitions.length} partitions listed.`);
}
