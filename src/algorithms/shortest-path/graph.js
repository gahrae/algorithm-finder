// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Graph helpers for the shortest-path family.
// A graph is { nodes: [{x, y}], edges: [{u, v, w}], directed: boolean }.
// Undirected edges are expanded into two arcs.

export function arcs(graph) {
  const out = [];
  for (const [id, e] of graph.edges.entries()) {
    out.push({ u: e.u, v: e.v, w: e.w, id });
    if (!graph.directed) out.push({ u: e.v, v: e.u, w: e.w, id });
  }
  return out;
}

export function adjacency(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  for (const a of arcs(graph)) adj[a.u].push(a);
  return adj;
}

export function hasNegativeEdge(graph) {
  return graph.edges.some((e) => e.w < 0);
}

/** Straight-line distance in weight units; graph.scale converts pixels to weight. */
export function straightLine(graph, a, b) {
  const p = graph.nodes[a];
  const q = graph.nodes[b];
  return Math.hypot(p.x - q.x, p.y - q.y) * (graph.scale ?? 1);
}

/** Walk predecessor links back from t. Empty when t is unreachable. */
export function pathTo(prev, s, t) {
  if (s === t) return [s];
  if (prev[t] === -1) return [];
  const path = [];
  const seen = new Set();
  for (let v = t; v !== -1; v = prev[v]) {
    if (seen.has(v)) return []; // a negative cycle left a loop in prev
    seen.add(v);
    path.push(v);
    if (v === s) return path.reverse();
  }
  return [];
}

/** Sum of edge weights along a path, using the cheapest parallel arc. */
export function pathWeight(graph, path) {
  if (path.length < 2) return path.length === 1 ? 0 : Infinity;
  const adj = adjacency(graph);
  let total = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    let best = Infinity;
    for (const a of adj[path[i]]) if (a.v === path[i + 1]) best = Math.min(best, a.w);
    total += best;
  }
  return total;
}

/** Arc ids along a path, for highlighting. */
export function pathEdgeIds(graph, path) {
  const adj = adjacency(graph);
  const ids = [];
  for (let i = 0; i + 1 < path.length; i++) {
    let best = null;
    for (const a of adj[path[i]]) if (a.v === path[i + 1] && (!best || a.w < best.w)) best = a;
    if (best) ids.push(best.id);
  }
  return ids;
}

/** Edge ids of the predecessor tree, for drawing. */
export function treeEdgeIds(graph, prev, prevEdge) {
  const ids = [];
  for (let v = 0; v < prev.length; v++) if (prev[v] !== -1 && prevEdge[v] !== -1) ids.push(prevEdge[v]);
  return ids;
}
