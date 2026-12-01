// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { bfs, summary, name } from './common.js';

export const meta = { id: 'builtin-map-of-sets', name: 'Built-in Map of Sets', everyday: true };

export const pseudocode = [
  'const adj = new Map(); for each vertex v: adj.set(v, new Set())',
  'for each edge uv: adj.get(u).add(v)   (and adj.get(v).add(u) if undirected)',
  'neighbours(v): adj.get(v)',
  'breadth-first search from s, using neighbours(v)',
  'edge s–t? adj.get(s).has(t)',
  'return the vertices reached and the answer',
];

/** An adjacency list built from JavaScript's own Map and Set. Not an algorithm: a way to store the graph. */
export function solve(g, s = 0, t = g.nodes.length - 1) {
  const n = g.nodes.length;
  const trace = createTrace(1500);
  const adj = new Map();
  for (let v = 0; v < n; v++) adj.set(v, new Set());
  trace.push({ line: 1, note: `A Map with ${n} empty Sets, one per vertex.` });
  for (const e of g.edges) {
    adj.get(e.u).add(e.v);
    if (!g.directed) adj.get(e.v).add(e.u);
  }
  const entries = [...adj.values()].reduce((sum, set) => sum + set.size, 0);
  const width = Math.max(1, ...[...adj.values()].map((set) => set.size));
  const table = (marks = {}) => ({ title: `Map of Sets: ${n} Sets holding ${entries} neighbours`, rows: g.nodes.map((_, v) => name(g, v)), cols: Array.from({ length: width }, (_, i) => i + 1), cells: [...adj.values()].map((set) => Array.from({ length: width }, (_, i) => (i < set.size ? name(g, [...set][i]) : ''))), marks });
  trace.push({ line: 2, table: table(), note: `Added ${g.edges.length} edge${g.edges.length === 1 ? '' : 's'}. A Set keeps each neighbour once, so repeated edges are stored once.` });
  let reads = 0;
  const order = bfs(
    g,
    s,
    (v) => {
      const found = [...adj.get(v)];
      reads += found.length;
      return found;
    },
    (v, found, fresh, queue, done) => {
      const marks = {};
      found.forEach((_, i) => (marks[`${v},${i}`] = 'good'));
      trace.push({ line: 3, table: table(marks), current: v, settled: done, frontier: queue, vars: { vertex: name(g, v), 'BFS reads': reads }, note: `adj.get(${name(g, v)}) holds ${found.length} neighbour${found.length === 1 ? '' : 's'}${fresh.length ? `; new: ${fresh.map((w) => name(g, w)).join(', ')}` : ''}.` });
    },
  );
  let adjacent = false;
  let test = 0;
  if (n > 0 && s >= 0 && s < n && t >= 0 && t < n) {
    test = 1;
    adjacent = adj.get(s).has(t);
    trace.push({ line: 5, table: table(), settled: order, nodeClass: { [s]: 'accent', [t]: 'accent' }, note: `adj.get(${name(g, s)}).has(${name(g, t)}) is ${adjacent}: one Set lookup.` });
  }
  return {
    reached: [...order].sort((a, b) => a - b),
    adjacent,
    summary: summary(n + entries, reads, test, adjacent, order.length),
    trace: trace.finish({ line: 6, table: table(), settled: order, vars: { 'BFS reads': reads }, note: `${order.length} vertices reached.` }),
  };
}
