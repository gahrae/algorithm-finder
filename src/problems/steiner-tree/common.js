// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the Steiner tree page. Graphs are undirected with non-negative
// weights; a vertex is a terminal when its node has terminal: true.
import { MinHeap } from '../../lib/heap.js';

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);
export const terminalsOf = (graph) => graph.nodes.flatMap((n, i) => (n.terminal ? [i] : []));

/** Adjacency lists of { v, w, id }, both directions. Loops are skipped. */
export function adjacency(graph) {
  const adj = graph.nodes.map(() => []);
  graph.edges.forEach((e, id) => {
    if (e.u === e.v) return;
    adj[e.u].push({ v: e.v, w: e.w, id });
    adj[e.v].push({ v: e.u, w: e.w, id });
  });
  return adj;
}

/** Dijkstra from a set of sources. Returns dist and the edge used to reach each vertex. */
export function dijkstra(graph, adj, sources) {
  const n = graph.nodes.length;
  const dist = new Array(n).fill(Infinity);
  const via = new Array(n).fill(-1);
  const heap = new MinHeap();
  for (const s of sources) {
    dist[s] = 0;
    heap.push(0, s);
  }
  while (heap.size) {
    const { key: d, value: u } = heap.pop();
    if (d > dist[u]) continue;
    for (const a of adj[u]) {
      if (d + a.w < dist[a.v]) {
        dist[a.v] = d + a.w;
        via[a.v] = a.id;
        heap.push(dist[a.v], a.v);
      }
    }
  }
  return { dist, via };
}

/** Edge ids on the shortest path found by dijkstra() back to its sources. */
export function pathEdges(graph, via, t) {
  const out = [];
  let v = t;
  const seen = new Set();
  while (via[v] !== -1 && !seen.has(v)) {
    seen.add(v);
    const e = graph.edges[via[v]];
    out.push(via[v]);
    v = e.u === v ? e.v : e.u;
  }
  return out;
}

/** Kruskal on a set of edge ids. Returns the forest's edge ids, lightest first. */
export function kruskal(graph, edgeIds) {
  const parent = graph.nodes.map((_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const out = [];
  for (const id of [...edgeIds].sort((a, b) => graph.edges[a].w - graph.edges[b].w || a - b)) {
    const a = find(graph.edges[id].u);
    const b = find(graph.edges[id].v);
    if (a === b) continue;
    parent[a] = b;
    out.push(id);
  }
  return out;
}

/** Repeatedly remove leaves that are not terminals. */
export function pruneLeaves(graph, edgeIds, isTerminal) {
  const ids = new Set(edgeIds);
  for (let changed = true; changed; ) {
    changed = false;
    const deg = new Map();
    for (const id of ids) for (const x of [graph.edges[id].u, graph.edges[id].v]) deg.set(x, (deg.get(x) ?? 0) + 1);
    for (const id of [...ids]) {
      const { u, v } = graph.edges[id];
      if ((deg.get(u) === 1 && !isTerminal[u]) || (deg.get(v) === 1 && !isTerminal[v])) {
        ids.delete(id);
        changed = true;
        break;
      }
    }
  }
  return [...ids];
}

export const weightOf = (graph, ids) => ids.reduce((s, id) => s + graph.edges[id].w, 0);

/** Vertices touched by a set of edges. */
export const verticesOf = (graph, ids) => [...new Set(ids.flatMap((id) => [graph.edges[id].u, graph.edges[id].v]))];

/** The answer every algorithm returns, with a final drawing. */
export function answer(graph, ids, trace, line, note, extra = {}) {
  const isT = graph.nodes.map((n) => !!n.terminal);
  const used = verticesOf(graph, ids);
  const steiner = used.filter((v) => !isT[v]);
  const weight = weightOf(graph, ids);
  return {
    edges: ids,
    weight,
    summary: { 'Tree weight': weight, 'Steiner vertices': steiner.length, ...extra },
    trace: trace.finish({
      line,
      edgeClass: Object.fromEntries(ids.map((id) => [id, 'good'])),
      nodeClass: Object.fromEntries(steiner.map((v) => [v, 'accent'])),
      vars: { weight },
      note,
    }),
  };
}

/** Error when the terminals are not all in one connected piece, else null. */
export function disconnected(graph, adj, terms) {
  if (terms.length < 2) return null;
  const { dist } = dijkstra(graph, adj, [terms[0]]);
  const lost = terms.find((t) => dist[t] === Infinity);
  return lost === undefined ? null : `Terminal ${label(graph, lost)} cannot be reached from ${label(graph, terms[0])}, so no tree connects them all.`;
}

export const negativeError = (graph) => (graph.edges.some((e) => e.w < 0) ? 'Edge weights must not be negative.' : null);
