// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the minimum spanning tree problem. Every edge is treated as
// undirected, whatever the graph's "directed" flag says.

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

export function edgeName(graph, id) {
  const e = graph.edges[id];
  return `${label(graph, e.u)}–${label(graph, e.v)}`;
}

/** Undirected adjacency lists of { v, w, id }. Self-loops are left out. */
export function adjacency(graph) {
  const adj = Array.from({ length: graph.nodes.length }, () => []);
  graph.edges.forEach((e, id) => {
    if (e.u === e.v) return;
    adj[e.u].push({ v: e.v, w: e.w, id });
    adj[e.v].push({ v: e.u, w: e.w, id });
  });
  return adj;
}

/** Edge a is lighter than edge b: by weight, then by edge index (a fixed tie-break). */
export function lighter(graph, a, b) {
  const wa = graph.edges[a].w;
  const wb = graph.edges[b].w;
  return wa < wb || (wa === wb && a < b);
}

/** Disjoint sets with union by size and path compression. */
export class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array(n).fill(1);
    this.count = n;
  }
  find(x) {
    let r = x;
    while (this.parent[r] !== r) r = this.parent[r];
    while (this.parent[x] !== r) [x, this.parent[x]] = [this.parent[x], r];
    return r;
  }
  union(a, b) {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) return false;
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra];
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    this.count--;
    return true;
  }
}

/** Component number (0, 1, 2, ...) for each vertex, numbered by smallest vertex. */
export function componentColours(uf, n) {
  const seen = new Map();
  const out = [];
  for (let v = 0; v < n; v++) {
    const r = uf.find(v);
    if (!seen.has(r)) seen.set(r, seen.size);
    out.push(seen.get(r));
  }
  return out;
}

/** Number of connected components of the whole graph. */
export function countComponents(graph) {
  const uf = new UnionFind(graph.nodes.length);
  for (const e of graph.edges) uf.union(e.u, e.v);
  return uf.count;
}

export function treeWeight(graph, ids) {
  return ids.reduce((s, id) => s + graph.edges[id].w, 0);
}

/** edgeClass for drawing: tree edges green, rejected edges faded. */
export function edgeClasses(tree, rejected = []) {
  const out = {};
  for (const id of rejected) out[id] = 'muted';
  for (const id of tree) out[id] = 'chosen';
  return out;
}

/**
 * Independent check of the minimum weight: the simple O(V²) array version of
 * Prim's algorithm, restarted in every component.
 */
export function minimumForestWeight(graph) {
  const n = graph.nodes.length;
  const best = new Array(n).fill(Infinity);
  const inTree = new Uint8Array(n);
  const w = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  for (const e of graph.edges) {
    if (e.u === e.v) continue;
    if (e.w < w[e.u][e.v]) w[e.u][e.v] = w[e.v][e.u] = e.w;
  }
  let total = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let v = 0; v < n; v++) if (!inTree[v] && (u === -1 || best[v] < best[u])) u = v;
    if (best[u] !== Infinity) total += best[u];
    inTree[u] = 1;
    for (let v = 0; v < n; v++) if (!inTree[v] && w[u][v] < best[v]) best[v] = w[u][v];
  }
  return total;
}
