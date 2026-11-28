// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readParams, counter, makeTrace, result } from './graphs.js';

export const meta = { id: 'prufer-tree', name: 'Random tree from a Prüfer sequence' };

export const pseudocode = [
  'a ← n − 2 random labels, each from 0 … n − 1',
  'degree(v) ← 1 + number of times v appears in a',
  'for each x in a: join x to the smallest v with degree(v) = 1; lower both degrees',
  'join the last two vertices of degree 1',
  'return the tree',
];

/** Every labelled tree on n vertices corresponds to exactly one sequence, so a random sequence gives a uniformly random tree. */
export function solve(input) {
  const { n, seed } = readParams(input);
  const rng = counter(seed);
  const trace = makeTrace();
  const edges = [];
  if (n < 2) return result(trace, n, edges, 0, 5, n === 1 ? 'One vertex is already a tree.' : 'No vertices.', { edges: Math.max(0, n - 1), connected: true });
  const a = Array.from({ length: n - 2 }, () => rng.int(n));
  const degree = new Array(n).fill(1);
  for (const x of a) degree[x]++;
  trace.push({ n, edges: [], line: 2, note: `Sequence: [${a.join(', ')}].`, list: a.map((x) => ({ text: x })), listTitle: 'Prüfer sequence', vars: { length: a.length } });
  a.forEach((x, i) => {
    let v = 0;
    while (degree[v] !== 1) v++;
    edges.push(v < x ? [v, x] : [x, v]);
    degree[v]--;
    degree[x]--;
    trace.push({ n, edges: edges.map((e) => [...e]), hot: [v, x], line: 3, note: `Next label ${x}: join it to leaf ${v}, the smallest vertex with one connection left.`, list: a.map((y, k) => ({ text: y, cls: k < i ? 'done' : k === i ? 'hot' : null })), listTitle: 'Prüfer sequence', vars: { edges: edges.length } });
  });
  const [u, w] = degree.flatMap((dg, v) => (dg === 1 ? [v] : []));
  edges.push([u, w]);
  trace.push({ n, edges: edges.map((e) => [...e]), hot: [u, w], line: 4, note: `Join the last two: ${u}–${w}.`, vars: { edges: edges.length } });
  return result(trace, n, edges, rng.draws, 5, `A tree: ${edges.length} edges, connected, no cycles.`, { edges: n - 1, connected: true });
}
