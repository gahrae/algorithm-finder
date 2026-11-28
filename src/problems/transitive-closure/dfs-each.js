// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency } from '../shortest-path/graph.js';
import { createTrace } from '../../lib/trace.js';
import { label, emptyReach, copyReach, countPairs, reachTable } from './common.js';

export const meta = { id: 'dfs-each', name: 'Depth-first search from every vertex' };

export const pseudocode = [
  'for each vertex s:',
  '    unmark every vertex; stack ← the edges leaving s',
  '    while the stack is not empty:',
  '        take an edge u → v from the stack',
  '        if v is not marked: mark v; reach[s][v] ← true',
  '            put every edge leaving v on the stack',
  'return reach',
];

/** One search per start vertex: O(V(V + E)) time, and the answer itself needs V² space. */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const reach = emptyReach(n);
  const trace = createTrace(1500);
  let scanned = 0;

  for (let s = 0; s < n; s++) {
    const stack = [...adj[s]].reverse();
    const marked = [];
    trace.push({ line: 2, current: s, frontier: stack.map((a) => a.v), table: reachTable(graph, copyReach(reach)), note: `Search from ${label(graph, s)}.` });
    while (stack.length) {
      const a = stack.pop();
      scanned++;
      if (reach[s][a.v]) continue;
      reach[s][a.v] = true;
      marked.push(a.v);
      for (let i = adj[a.v].length - 1; i >= 0; i--) stack.push(adj[a.v][i]);
      trace.push({
        line: 5,
        current: s,
        edge: a.id,
        settled: [...marked],
        frontier: [...new Set(stack.map((x) => x.v))].filter((v) => !reach[s][v]),
        table: reachTable(graph, copyReach(reach), { [`${s},${a.v}`]: 'good' }),
        note: `${label(graph, s)} reaches ${label(graph, a.v)} (via ${label(graph, a.u)} → ${label(graph, a.v)}).`,
      });
    }
  }

  const pairs = countPairs(reach);
  return {
    reach,
    summary: { 'Reachable pairs': pairs, 'Edges scanned': scanned },
    stats: { scanned },
    trace: trace.finish({ line: 7, table: reachTable(graph, reach), note: `Done: ${pairs} reachable pairs after ${n} searches, ${scanned} edges scanned.` }),
  };
}
