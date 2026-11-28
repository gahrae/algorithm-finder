// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for drawing paths and cycles by edge index.

/** Index of an input edge joining a and b (either direction), or -1. */
export function edgeIndex(graph, a, b) {
  return graph.edges.findIndex((e) => (e.u === a && e.v === b) || (e.u === b && e.v === a));
}

/** Edge indices along an open path. */
export function pathEdges(graph, path) {
  const out = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const id = edgeIndex(graph, path[i], path[i + 1]);
    if (id >= 0) out.push(id);
  }
  return out;
}

/** Edge indices around a closed cycle, including the closing edge. */
export function cycleEdges(graph, cycle) {
  if (cycle.length < 3) return [];
  return [...pathEdges(graph, cycle), edgeIndex(graph, cycle[cycle.length - 1], cycle[0])].filter((i) => i >= 0);
}
