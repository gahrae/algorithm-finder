// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the matching page. Edges are treated as undirected whatever
// the graph's `directed` flag says; self-loops can never be matched.
import { adjacency } from '../shortest-path/graph.js';

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

/** Undirected adjacency lists of arcs { u, v, id }, without self-loops. */
export function undirectedAdjacency(graph) {
  return adjacency({ ...graph, directed: false }).map((list) => list.filter((a) => a.u !== a.v));
}

/**
 * Two-colour the vertices by breadth-first search. Returns { side } with 0
 * (left) or 1 (right) per vertex, or { conflict: edge id } if some edge
 * joins two vertices of the same colour, which means an odd cycle.
 */
export function bipartition(graph) {
  const n = graph.nodes.length;
  const adj = undirectedAdjacency(graph);
  const side = new Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (side[s] !== -1) continue;
    side[s] = 0;
    const queue = [s];
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i];
      for (const a of adj[u]) {
        if (side[a.v] === -1) {
          side[a.v] = 1 - side[u];
          queue.push(a.v);
        } else if (side[a.v] === side[u]) return { conflict: a.id };
      }
    }
  }
  return { side };
}

export function notBipartite(graph, conflict) {
  const e = graph.edges[conflict];
  return { error: `Not bipartite: the edge ${label(graph, e.u)} – ${label(graph, e.v)} closes an odd cycle, so the vertices cannot be split into two sides. Use the blossom algorithm.` };
}

/** Edge ids of the matched pairs given mate[], using the first edge between each pair. */
export function matchedEdges(graph, mate) {
  const ids = [];
  const used = new Set();
  graph.edges.forEach((e, id) => {
    if (e.u !== e.v && mate[e.u] === e.v && mate[e.v] === e.u && !used.has(`${Math.min(e.u, e.v)}-${Math.max(e.u, e.v)}`)) {
      used.add(`${Math.min(e.u, e.v)}-${Math.max(e.u, e.v)}`);
      ids.push(id);
    }
  });
  return ids;
}

/** Drawing for a step: matched edges green, matched vertices marked done. */
export function matchingView(graph, mate, extra = {}) {
  const edgeClass = {};
  for (const id of matchedEdges(graph, mate)) edgeClass[id] = 'chosen';
  const nodeClass = {};
  mate.forEach((m, v) => {
    if (m !== -1) nodeClass[v] = 'done';
  });
  return { edgeClass: { ...edgeClass, ...(extra.edgeClass ?? {}) }, nodeClass: { ...nodeClass, ...(extra.nodeClass ?? {}) } };
}

/** Labels under vertices: L or R for the two sides. */
export function sideLabels(side) {
  return Object.fromEntries(side.map((s, v) => [v, s === 0 ? 'L' : 'R']));
}

export function result(graph, mate, stats, trace, note, line) {
  const matching = matchedEdges(graph, mate);
  const summary = { 'Matched pairs': matching.length, 'Edges examined': stats.examined };
  if (stats.phases !== undefined) summary.Phases = stats.phases;
  if (stats.searches !== undefined) summary.Searches = stats.searches;
  if (stats.blossoms !== undefined) summary.Blossoms = stats.blossoms;
  return {
    matching,
    mate,
    size: matching.length,
    summary,
    stats,
    trace: trace.finish({ line, ...matchingView(graph, mate), note }),
  };
}
