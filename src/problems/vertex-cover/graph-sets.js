// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Small helpers for problems whose answer is a set of vertices.
// The input is a graph { nodes, edges, directed }. Edges are read as
// undirected; self-loops and repeated edges are ignored.

/** Neighbour sets, one per vertex. */
export function neighbours(graph) {
  const nb = graph.nodes.map(() => new Set());
  for (const e of graph.edges) {
    if (e.u === e.v || nb[e.u] === undefined || nb[e.v] === undefined) continue;
    nb[e.u].add(e.v);
    nb[e.v].add(e.u);
  }
  return nb;
}

/** Distinct undirected edges as [u, v] pairs with u < v, plus the index of one input edge for each. */
export function simpleEdges(graph) {
  const seen = new Map();
  graph.edges.forEach((e, id) => {
    if (e.u === e.v) return;
    const key = e.u < e.v ? `${e.u},${e.v}` : `${e.v},${e.u}`;
    if (!seen.has(key)) seen.set(key, { u: Math.min(e.u, e.v), v: Math.max(e.u, e.v), id });
  });
  return [...seen.values()];
}

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);
export const labels = (graph, vs) => (vs.length ? [...vs].sort((a, b) => a - b).map((v) => label(graph, v)).join(', ') : 'none');

/** nodeClass map: each vertex in `sets` gets that set's class (later sets win). */
export function classes(...pairs) {
  const out = {};
  for (const [vs, cls] of pairs) for (const v of vs) out[v] = cls;
  return out;
}

/** edgeClass map for input edges: cls(e) returns a class or null. */
export function edgeClasses(graph, cls) {
  const out = {};
  graph.edges.forEach((e, i) => {
    const c = cls(e, i);
    if (c) out[i] = c;
  });
  return out;
}

/** Basic structural checks shared by every vertex-set answer. */
export function checkVertexList(graph, res) {
  const vs = res.vertices;
  if (!Array.isArray(vs)) return 'answer must list its vertices';
  const n = graph.nodes.length;
  if (vs.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return 'answer lists a vertex that is not in the graph';
  if (new Set(vs).size !== vs.length) return 'answer lists a vertex twice';
  if (res.size !== vs.length) return `size is ${res.size} but ${vs.length} vertices are listed`;
  return null;
}
