// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readParams, counter, makeTrace, result, edgeKey } from './graphs.js';

export const meta = { id: 'gnm', name: 'G(n, m): draw m distinct edges' };

export const pseudocode = [
  'while the graph has fewer than m edges:',
  '    pick two different vertices u, v at random',
  '    if uv is already an edge: try again',
  '    else: add the edge uv',
  'return the graph',
];

/** Erdős–Rényi model: exactly m edges, every such graph equally likely. Duplicates are rejected and redrawn. */
export function solve(input) {
  const { n, m, seed } = readParams(input);
  const pairs = (n * (n - 1)) / 2;
  if (m > pairs) return { error: `${n} vertices have only ${pairs} pairs, so m can be at most ${pairs}.` };
  const rng = counter(seed);
  const trace = makeTrace();
  const edges = [];
  const seen = new Set();
  let rejected = 0;
  while (edges.length < m) {
    const u = rng.int(n);
    let v = rng.int(n - 1);
    if (v >= u) v++; // a different vertex, uniformly
    const key = edgeKey(u, v);
    if (seen.has(key)) {
      rejected++;
      trace.push({ n, edges: edges.map((e) => [...e]), rejected: [u, v], line: 3, note: `${Math.min(u, v)}–${Math.max(u, v)} is already an edge: draw again.`, vars: { edges: edges.length, rejected } });
      continue;
    }
    seen.add(key);
    edges.push(u < v ? [u, v] : [v, u]);
    trace.push({ n, edges: edges.map((e) => [...e]), hot: [u, v], line: 4, note: `Add ${Math.min(u, v)}–${Math.max(u, v)}.`, vars: { edges: edges.length, rejected } });
  }
  return result(trace, n, edges, rng.draws, 5, `${m} edges, after ${rejected} rejected duplicate${rejected === 1 ? '' : 's'}.`, { edges: m }, { Rejected: rejected });
}
