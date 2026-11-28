// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers shared by the connected-components algorithms.
// A graph is { nodes: [{ x, y, label }], edges: [{ u, v, w }], directed }.

/** Out-arcs per vertex. Undirected edges give one arc each way. Arcs carry the edge id. */
export function outArcs(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => {
    adj[e.u].push({ v: e.v, id });
    if (!graph.directed && e.u !== e.v) adj[e.v].push({ v: e.u, id });
  });
  return adj;
}

/** Arcs with every edge usable in both directions (for weak components). */
export function bothWays(graph) {
  return outArcs({ ...graph, directed: false });
}

/** Arcs of the reversed graph: v → u for every edge u → v. */
export function reversedArcs(graph) {
  if (!graph.directed) return outArcs(graph);
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => adj[e.v].push({ v: e.u, id }));
  return adj;
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

/** Component number per vertex shown under it, e.g. "C2"; nothing for unlabelled ones. */
export function compLabels(comp) {
  const out = {};
  comp.forEach((c, v) => {
    if (c >= 0) out[v] = `C${c + 1}`;
  });
  return out;
}

/** Vertex lists per component, for the final note and the answer. */
export function groups(comp) {
  const out = [];
  comp.forEach((c, v) => {
    if (c < 0) return;
    (out[c] ??= []).push(v);
  });
  return out.filter(Boolean);
}

export function describe(graph, comp) {
  return groups(comp)
    .map((g) => `{${g.map((v) => label(graph, v)).join(', ')}}`)
    .join(' ');
}
