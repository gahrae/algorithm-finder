// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { bfs, summary, name } from './common.js';

export const meta = { id: 'edge-list', name: 'Edge list' };

export const pseudocode = [
  'E ← the list of edges, each stored as a pair (u, v)',
  'neighbours(v): read every pair; keep the other end of each pair that starts at v (or touches v, if undirected)',
  'breadth-first search from s, using neighbours(v)',
  'edge s–t? read pairs until one joins s and t',
  'return the vertices reached and the answer',
];

/** 2m cells, the least of the three, but every neighbour query reads all m edges. */
export function solve(g, s = 0, t = g.nodes.length - 1) {
  const n = g.nodes.length;
  const m = g.edges.length;
  const trace = createTrace(1500);
  const E = g.edges.map((e) => [e.u, e.v]);
  const table = (marks = {}) => ({ title: `Edge list: ${m} pairs, ${2 * m} cells`, rows: E.map((_, i) => i + 1), cols: ['u', 'v'], cells: E.map(([u, v]) => [name(g, u), name(g, v)]), marks });
  trace.push({ line: 1, table: table(), note: `Stored ${m} edges as pairs of vertices.` });
  let reads = 0;
  const order = bfs(
    g,
    s,
    (v) => {
      const out = [];
      for (const [u, w] of E) {
        reads++;
        if (u === v) out.push(w);
        else if (!g.directed && w === v) out.push(u);
      }
      return out;
    },
    (v, found, fresh, queue, done) => {
      const marks = {};
      E.forEach(([u, w], i) => {
        const hit = u === v || (!g.directed && w === v);
        marks[`${i},0`] = marks[`${i},1`] = hit ? 'good' : 'muted';
      });
      trace.push({ line: 2, table: table(marks), current: v, settled: done, frontier: queue, vars: { vertex: name(g, v), 'BFS reads': reads }, note: `Read all ${m} pairs to find ${found.length} touching ${name(g, v)}${fresh.length ? `; new: ${fresh.map((w) => name(g, w)).join(', ')}` : ''}.` });
    },
  );
  let test = 0;
  let adjacent = false;
  if (n > 0 && s >= 0 && s < n && t >= 0 && t < n) {
    const marks = {};
    for (let i = 0; i < m; i++) {
      test++;
      const [u, w] = E[i];
      if ((u === s && w === t) || (!g.directed && u === t && w === s)) {
        adjacent = true;
        marks[`${i},0`] = marks[`${i},1`] = 'good';
        break;
      }
      marks[`${i},0`] = marks[`${i},1`] = 'muted';
    }
    trace.push({ line: 4, table: table(marks), settled: order, nodeClass: { [s]: 'accent', [t]: 'accent' }, vars: { 'edge test reads': test }, note: `Is ${name(g, s)}–${name(g, t)} an edge? Read ${test} pair${test === 1 ? '' : 's'}: ${adjacent ? 'yes' : 'no'}.` });
  }
  return {
    reached: [...order].sort((a, b) => a - b),
    adjacent,
    summary: summary(2 * m, reads, test, adjacent, order.length),
    trace: trace.finish({ line: 5, table: table(), settled: order, vars: { 'BFS reads': reads, 'edge test reads': test }, note: `${order.length} vertices reached with ${reads} pair reads; the list uses ${2 * m} cells.` }),
  };
}
