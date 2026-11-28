// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers shared by the topological sort algorithms.
// A graph is { nodes: [{ x, y, label }], edges: [{ u, v, w }], directed: true }.

/** Out-arcs per vertex; each arc carries its edge id. */
export function outArcs(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => adj[e.u].push({ v: e.v, id }));
  return adj;
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

export function names(graph, vs) {
  return vs.map((v) => label(graph, v)).join(', ');
}

export const UNDIRECTED = 'Topological order needs a directed graph: every undirected edge would be a two-way cycle.';
