// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the feedback set page. Graphs are undirected; a loop or two
// parallel edges count as a cycle.

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);

export const DIRECTED_ERROR = 'This page covers undirected graphs. For directed graphs the edge version (feedback arc set) is NP-hard too.';

/** Union-find over vertices. */
export function unionFind(n) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  return {
    find,
    /** Join the sets of a and b; false if they were already joined (the edge closes a cycle). */
    union(a, b) {
      const x = find(a);
      const y = find(b);
      if (x === y) return false;
      parent[x] = y;
      return true;
    },
  };
}

/** True if the graph has no cycle once the given vertices and edges are removed. */
export function acyclicWithout(graph, removedVertices = [], removedEdges = []) {
  const gone = new Set(removedVertices);
  const cut = new Set(removedEdges);
  const uf = unionFind(graph.nodes.length);
  for (const [i, e] of graph.edges.entries()) {
    if (cut.has(i) || gone.has(e.u) || gone.has(e.v)) continue;
    if (!uf.union(e.u, e.v)) return false;
  }
  return true;
}

/** Number of connected pieces. */
export function components(graph) {
  const uf = unionFind(graph.nodes.length);
  let c = graph.nodes.length;
  for (const e of graph.edges) if (uf.union(e.u, e.v)) c--;
  return c;
}

/**
 * Repeatedly delete vertices with at most one remaining edge (a loop counts
 * twice): they cannot lie on a cycle. Returns the set of vertices left.
 */
export function pruneTrees(graph, alive) {
  const left = new Set(alive);
  for (let changed = true; changed; ) {
    changed = false;
    const deg = new Map([...left].map((v) => [v, 0]));
    for (const e of graph.edges) {
      if (!left.has(e.u) || !left.has(e.v)) continue;
      deg.set(e.u, deg.get(e.u) + 1);
      deg.set(e.v, deg.get(e.v) + 1);
    }
    for (const [v, d] of deg) if (d <= 1) {
      left.delete(v);
      changed = true;
    }
  }
  return left;
}

/** Drawing helpers: removed vertices red, removed edges red. */
export function removedLook(graph, vertices, edges = []) {
  const gone = new Set(vertices);
  const edgeClass = {};
  graph.edges.forEach((e, i) => {
    if (gone.has(e.u) || gone.has(e.v)) edgeClass[i] = 'muted';
  });
  for (const i of edges) edgeClass[i] = 'bad';
  return { nodeClass: Object.fromEntries([...gone].map((v) => [v, 'bad'])), edgeClass };
}
