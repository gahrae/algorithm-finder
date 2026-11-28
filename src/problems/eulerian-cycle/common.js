// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the Eulerian cycle / Chinese postman problem. Graphs are
// treated as undirected multigraphs: parallel edges and self-loops are fine.

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

/** Adjacency lists of { v, id }. A self-loop appears twice at its vertex, like its degree. */
export function adjacency(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => {
    adj[e.u].push({ v: e.v, id });
    adj[e.v].push({ v: e.u, id });
  });
  return adj;
}

export function degrees(graph) {
  const d = new Array(graph.nodes.length).fill(0);
  for (const e of graph.edges) {
    d[e.u]++;
    d[e.v]++;
  }
  return d;
}

/** True if every vertex that has an edge can reach every other such vertex. */
export function edgesConnected(graph) {
  const adj = adjacency(graph);
  const start = adj.findIndex((a) => a.length);
  if (start === -1) return true;
  const seen = new Uint8Array(graph.nodes.length);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) for (const a of adj[stack.pop()]) if (!seen[a.v]) (seen[a.v] = 1), stack.push(a.v);
  return adj.every((a, v) => !a.length || seen[v]);
}

/**
 * The degree test (Euler's theorem, with Hierholzer's proof): an Eulerian
 * cycle exists if every degree is even and the edges are connected; an
 * Eulerian trail if exactly two degrees are odd.
 */
export function eulerStatus(graph) {
  const deg = degrees(graph);
  const odd = deg.map((d, v) => (d % 2 ? v : -1)).filter((v) => v >= 0);
  const connected = edgesConnected(graph);
  const firstWithEdge = deg.findIndex((d) => d > 0);
  if (!connected) return { kind: 'none', odd, deg, start: -1, reason: 'the edges are not all connected' };
  if (odd.length === 0) return { kind: 'cycle', odd, deg, start: firstWithEdge, reason: 'every vertex has even degree' };
  if (odd.length === 2) return { kind: 'trail', odd, deg, start: odd[0], reason: 'exactly two vertices have odd degree' };
  return { kind: 'none', odd, deg, start: -1, reason: `${odd.length} vertices have odd degree` };
}

export function degreeLabels(deg) {
  return Object.fromEntries(deg.map((d, v) => [v, `deg ${d}`]));
}

export function oddClasses(odd) {
  return Object.fromEntries(odd.map((v) => [v, 'bad']));
}

/** Edge labels showing when each edge was walked: "3", or "3,9" if walked twice. */
export function walkLabels(trail) {
  const at = {};
  trail.forEach((id, i) => (at[id] = at[id] ? `${at[id]},${i + 1}` : String(i + 1)));
  return at;
}

export function totalWeight(graph, ids) {
  return ids.reduce((s, id) => s + graph.edges[id].w, 0);
}

export function resultName(kind) {
  return kind === 'cycle' ? 'Eulerian cycle' : kind === 'trail' ? 'Eulerian trail' : 'None exists';
}

/** Result for a graph that fails the degree test. */
export function noTour(graph, status, trace, line) {
  return {
    exists: false,
    kind: 'none',
    cover: 'once',
    walk: [],
    trail: [],
    reason: status.reason,
    trace: trace.finish({ line, nodeClass: oddClasses(status.odd), nodeLabel: degreeLabels(status.deg), note: `No Eulerian cycle or trail: ${status.reason}.` }),
    summary: { Result: 'None exists', 'Edges walked': 0, 'Total weight': 0 },
  };
}
