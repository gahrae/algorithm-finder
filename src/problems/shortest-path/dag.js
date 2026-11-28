// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, pathTo } from './graph.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'dag',
  name: 'DAG shortest path (topological order)',
  weights: 'any, including negative; graph must be directed with no cycles',
};

export const pseudocode = [
  'order ← the vertices in topological order (fail if there is a cycle)',
  'dist[s] ← 0; every other dist ← ∞',
  'for each vertex u in order:',
  '    for each edge u → v with weight w:',
  '        if dist[u] + w < dist[v]:',
  '            dist[v] ← dist[u] + w; prev[v] ← u',
  'return dist, prev',
];

/** One pass in topological order: every edge is relaxed once. O(V + E). */
export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  if (!graph.directed) {
    return { error: 'Needs a directed graph: an undirected edge is a two-way cycle.', trace: trace.finish({ line: 1 }) };
  }
  const adj = adjacency(graph);

  // Kahn's algorithm for the topological order.
  const indeg = new Array(n).fill(0);
  for (const list of adj) for (const a of list) indeg[a.v]++;
  const order = [];
  const ready = [];
  for (let v = 0; v < n; v++) if (indeg[v] === 0) ready.push(v);
  while (ready.length) {
    const u = ready.shift();
    order.push(u);
    for (const a of adj[u]) if (--indeg[a.v] === 0) ready.push(a.v);
  }
  if (order.length < n) {
    const stuck = [];
    for (let v = 0; v < n; v++) if (indeg[v] > 0) stuck.push(v);
    return {
      error: 'The graph has a cycle, so there is no topological order.',
      trace: trace.finish({ line: 1, cycle: stuck, note: 'These vertices sit on or behind a cycle; no order can put every edge forwards.' }),
    };
  }
  trace.push({ line: 1, order: [...order], note: `Topological order: ${order.map((v) => label(graph, v)).join(', ')}.` });

  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const settled = [];
  let relaxations = 0;
  dist[s] = 0;

  for (const u of order) {
    settled.push(u);
    if (dist[u] === Infinity) continue; // not reachable from s
    trace.push({ line: 3, current: u, settled: [...settled], dist: [...dist], prev: [...prevEdge], order, note: `Visit ${label(graph, u)} (distance ${dist[u]}); every edge into it is already done.` });
    for (const a of adj[u]) {
      relaxations++;
      if (dist[u] + a.w < dist[a.v]) {
        dist[a.v] = dist[u] + a.w;
        prev[a.v] = u;
        prevEdge[a.v] = a.id;
        trace.push({ line: 6, current: u, edge: a.id, settled: [...settled], dist: [...dist], prev: [...prevEdge], order, note: `${label(graph, a.v)} improves to ${dist[a.v]}.` });
      }
    }
  }

  const path = pathTo(prev, s, t);
  const result = trace.finish({
    line: 7,
    settled,
    dist: [...dist],
    prev: [...prevEdge],
    path,
    order,
    note: path.length ? `Distance to ${label(graph, t)}: ${dist[t]}, with each edge relaxed once.` : `${label(graph, t)} cannot be reached.`,
  });
  return { dist, prev, path, distance: dist[t], trace: result, stats: { settled: settled.length, relaxations } };
}

function label(graph, v) {
  return graph.nodes[v].label ?? String(v);
}
