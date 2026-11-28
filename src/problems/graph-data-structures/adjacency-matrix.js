// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { bfs, summary, name } from './common.js';

export const meta = { id: 'adjacency-matrix', name: 'Adjacency matrix' };

export const pseudocode = [
  'A ← an n × n table of 0s; for each edge uv: A[u][v] ← 1 (and A[v][u] ← 1 if undirected)',
  'neighbours(v): read the whole row A[v][0..n−1] and keep the columns holding 1',
  'breadth-first search from s, using neighbours(v)',
  'edge s–t? read the single cell A[s][t]',
  'return the vertices reached and the answer',
];

/** n² cells, whatever the number of edges. Edge test O(1); listing a vertex's neighbours O(n). */
export function solve(g, s = 0, t = g.nodes.length - 1) {
  const n = g.nodes.length;
  const trace = createTrace(1500);
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const e of g.edges) {
    A[e.u][e.v] = 1;
    if (!g.directed) A[e.v][e.u] = 1;
  }
  const labels = g.nodes.map((_, v) => name(g, v));
  const table = (marks = {}) => ({ title: `Adjacency matrix: ${n} × ${n} = ${n * n} cells`, rows: labels, cols: labels, cells: A, marks });
  trace.push({ line: 1, table: table(), note: `Built a ${n} × ${n} table: ${n * n} cells for ${g.edges.length} edges.` });
  let reads = 0;
  const order = bfs(
    g,
    s,
    (v) => {
      reads += n;
      return A[v].flatMap((x, w) => (x ? [w] : []));
    },
    (v, found, fresh, queue, done) => {
      const marks = {};
      for (let w = 0; w < n; w++) marks[`${v},${w}`] = A[v][w] ? 'good' : 'hot';
      trace.push({ line: 2, table: table(marks), current: v, settled: done, frontier: queue, vars: { vertex: name(g, v), 'BFS reads': reads }, note: `Read all ${n} cells of row ${name(g, v)} to find ${found.length} neighbour${found.length === 1 ? '' : 's'}${fresh.length ? `; new: ${fresh.map((w) => name(g, w)).join(', ')}` : ''}.` });
    },
  );
  const ok = n > 0 && s >= 0 && s < n && t >= 0 && t < n;
  const adjacent = ok && A[s][t] === 1;
  const test = ok ? 1 : 0;
  if (ok) trace.push({ line: 4, table: table({ [`${s},${t}`]: adjacent ? 'good' : 'bad' }), settled: order, nodeClass: { [s]: 'accent', [t]: 'accent' }, vars: { 'edge test reads': test }, note: `Is ${name(g, s)}–${name(g, t)} an edge? One look at A[${name(g, s)}][${name(g, t)}]: ${adjacent ? 'yes' : 'no'}.` });
  return {
    reached: [...order].sort((a, b) => a - b),
    adjacent,
    summary: summary(n * n, reads, test, adjacent, order.length),
    trace: trace.finish({ line: 5, table: table(), settled: order, vars: { 'BFS reads': reads, 'edge test reads': test }, note: `${order.length} vertices reached with ${reads} cell reads; the matrix uses ${n * n} cells.` }),
  };
}
