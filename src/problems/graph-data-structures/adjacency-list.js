// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { bfs, summary, name } from './common.js';

export const meta = { id: 'adjacency-list', name: 'Adjacency list' };

export const pseudocode = [
  'L ← an array of n empty lists; for each edge uv: add v to L[u] (and u to L[v] if undirected)',
  'neighbours(v): read the list L[v]',
  'breadth-first search from s, using neighbours(v)',
  'edge s–t? scan the shorter of L[s] and L[t] for the other end',
  'return the vertices reached and the answer',
];

/** n + (one entry per edge end) cells. Listing neighbours O(1 + deg v); edge test O(1 + min degree). */
export function solve(g, s = 0, t = g.nodes.length - 1) {
  const n = g.nodes.length;
  const trace = createTrace(1500);
  const L = Array.from({ length: n }, () => []);
  for (const e of g.edges) {
    L[e.u].push(e.v);
    if (!g.directed) L[e.v].push(e.u);
  }
  const entries = L.reduce((t2, l) => t2 + l.length, 0);
  const width = Math.max(1, ...L.map((l) => l.length));
  const table = (marks = {}) => ({ title: `Adjacency lists: ${n} lists holding ${entries} entries`, rows: g.nodes.map((_, v) => name(g, v)), cols: Array.from({ length: width }, (_, i) => i + 1), cells: L.map((l) => Array.from({ length: width }, (_, i) => (i < l.length ? name(g, l[i]) : ''))), marks });
  trace.push({ line: 1, table: table(), note: `Built ${n} lists with ${entries} entries in all${g.directed ? '' : ' (each undirected edge appears in both lists)'}.` });
  let reads = 0;
  const order = bfs(
    g,
    s,
    (v) => {
      reads += L[v].length;
      return L[v];
    },
    (v, found, fresh, queue, done) => {
      const marks = {};
      L[v].forEach((_, i) => (marks[`${v},${i}`] = 'good'));
      trace.push({ line: 2, table: table(marks), current: v, settled: done, frontier: queue, vars: { vertex: name(g, v), 'BFS reads': reads }, note: `List ${name(g, v)} holds ${found.length} neighbour${found.length === 1 ? '' : 's'}${fresh.length ? `; new: ${fresh.map((w) => name(g, w)).join(', ')}` : ''}.` });
    },
  );
  let test = 0;
  let adjacent = false;
  if (n > 0 && s >= 0 && s < n && t >= 0 && t < n) {
    // Directed: only L[s] says whether s→t exists. Undirected: either list will do, so use the shorter.
    const [from, to] = !g.directed && L[t].length < L[s].length ? [t, s] : [s, t];
    const marks = {};
    for (let i = 0; i < L[from].length; i++) {
      test++;
      if (L[from][i] === to) {
        adjacent = true;
        marks[`${from},${i}`] = 'good';
        break;
      }
      marks[`${from},${i}`] = 'muted';
    }
    trace.push({ line: 4, table: table(marks), settled: order, nodeClass: { [s]: 'accent', [t]: 'accent' }, vars: { 'edge test reads': test }, note: `Is ${name(g, s)}–${name(g, t)} an edge? Scanned ${test} entr${test === 1 ? 'y' : 'ies'} of list ${name(g, from)}: ${adjacent ? 'yes' : 'no'}.` });
  }
  return {
    reached: [...order].sort((a, b) => a - b),
    adjacent,
    summary: summary(n + entries, reads, test, adjacent, order.length),
    trace: trace.finish({ line: 5, table: table(), settled: order, vars: { 'BFS reads': reads, 'edge test reads': test }, note: `${order.length} vertices reached with ${reads} list reads; the lists use ${n + entries} cells.` }),
  };
}
