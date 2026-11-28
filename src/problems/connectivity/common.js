// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the connectivity page. Graphs are treated as undirected:
// { nodes, edges: [{ u, v }] }. Loops are ignored; parallel edges count.

/** adj[v] = [{ to, edge }], skipping self-loops. */
export function neighbours(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => {
    if (e.u === e.v) return;
    adj[e.u].push({ to: e.v, edge: id });
    adj[e.v].push({ to: e.u, edge: id });
  });
  return adj;
}

/**
 * Number of connected components when the vertices in `goneV` and the edges
 * in `goneE` are removed. `count.edges` is increased by every adjacency entry
 * looked at, so methods can be compared by work done.
 */
export function components(adj, goneV = new Set(), goneE = new Set(), count = { edges: 0 }) {
  const n = adj.length;
  const seen = new Uint8Array(n);
  let c = 0;
  for (let s = 0; s < n; s++) {
    if (seen[s] || goneV.has(s)) continue;
    c++;
    seen[s] = 1;
    const stack = [s];
    while (stack.length) {
      const u = stack.pop();
      for (const { to, edge } of adj[u]) {
        count.edges++;
        if (goneE.has(edge) || goneV.has(to) || seen[to]) continue;
        seen[to] = 1;
        stack.push(to);
      }
    }
  }
  return c;
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

export function edgeText(graph, i) {
  const e = graph.edges[i];
  return `${label(graph, e.u)}–${label(graph, e.v)}`;
}

/** Cut vertices and bridges by definition: remove each one and count components. Used to check answers. */
export function referenceAnswer(graph) {
  const adj = neighbours(graph);
  const base = components(adj);
  const cutVertices = [];
  for (let v = 0; v < adj.length; v++) if (components(adj, new Set([v])) > base) cutVertices.push(v);
  const bridges = [];
  graph.edges.forEach((e, i) => {
    if (e.u !== e.v && components(adj, new Set(), new Set([i])) > base) bridges.push(i);
  });
  return { cutVertices, bridges };
}
