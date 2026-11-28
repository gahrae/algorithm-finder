// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readParams, counter, makeTrace, result } from './graphs.js';

export const meta = { id: 'gnp', name: 'G(n, p): flip a coin for every pair' };

export const pseudocode = [
  'for each pair of vertices u < v:',
  '    with probability p: add the edge uv',
  'return the graph',
];

/** Erdős–Rényi–Gilbert model: every one of the n(n − 1)/2 pairs is an edge independently with probability p. */
export function solve(input) {
  const { n, p, seed } = readParams(input);
  const rng = counter(seed);
  const trace = makeTrace();
  const edges = [];
  let skipped = 0;
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (rng.random() < p) {
        edges.push([u, v]);
        trace.push({ n, edges: edges.map((e) => [...e]), hot: [u, v], line: 2, note: `Pair ${u}–${v}: the coin says yes, add the edge.${skipped ? ` (${skipped} pair${skipped === 1 ? '' : 's'} skipped since the last edge.)` : ''}`, vars: { pairs: rng.draws, edges: edges.length } });
        skipped = 0;
      } else skipped++;
    }
  }
  return result(trace, n, edges, rng.draws, 3, `Checked all ${rng.draws} pairs; ${edges.length} edges (expected about ${Math.round(((n * (n - 1)) / 2) * p * 10) / 10}).`);
}
