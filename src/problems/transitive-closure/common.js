// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the transitive closure page. reach[u][v] is true when there is
// a path of one or more edges from u to v, so reach[u][u] is true only when
// u lies on a cycle.
import { adjacency } from '../shortest-path/graph.js';

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

export function emptyReach(n) {
  return Array.from({ length: n }, () => new Array(n).fill(false));
}

export function copyReach(reach) {
  return reach.map((row) => [...row]);
}

/** Number of pairs (u, v) with u ≠ v and a path from u to v. */
export function countPairs(reach) {
  let c = 0;
  for (let u = 0; u < reach.length; u++) for (let v = 0; v < reach.length; v++) if (u !== v && reach[u][v]) c++;
  return c;
}

/** The reachability matrix as a step table. `marks` is { 'r,c': cls }. */
export function reachTable(graph, reach, marks = {}, title = 'reach[row][column]: 1 means the row vertex can reach the column vertex') {
  const labels = graph.nodes.map((_, i) => label(graph, i));
  return { title, rows: labels, cols: labels, cells: reach.map((row) => row.map((b) => (b ? '1' : '·'))), marks };
}

/** Reference answer by breadth-first search from every vertex. */
export function referenceReach(graph) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const reach = emptyReach(n);
  for (let s = 0; s < n; s++) {
    const queue = adj[s].map((a) => a.v);
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];
      if (reach[s][v]) continue;
      reach[s][v] = true;
      for (const a of adj[v]) if (!reach[s][a.v]) queue.push(a.v);
    }
  }
  return reach;
}

/** Topological order by repeatedly removing vertices with no incoming edge, or null if there is a cycle. */
export function topologicalOrder(graph) {
  const n = graph.nodes.length;
  const indeg = new Array(n).fill(0);
  for (const e of graph.edges) indeg[e.v]++;
  const order = [];
  for (let v = 0; v < n; v++) if (indeg[v] === 0) order.push(v);
  const adj = adjacency(graph);
  for (let i = 0; i < order.length; i++) for (const a of adj[order[i]]) if (--indeg[a.v] === 0) order.push(a.v);
  return order.length === n ? order : null;
}
