// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, arcs, pathTo, straightLine, hasNegativeEdge } from './graph.js';
import { MinHeap } from '../../lib/heap.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'a-star',
  name: 'A* search',
  weights: 'non-negative; needs a distance estimate to the target',
};

export const pseudocode = [
  'g[s] ← 0; queue s with priority h(s)',
  'while the queue is not empty:',
  '    u ← remove the queued vertex with the smallest g[u] + h(u)',
  '    if u is the target: stop',
  '    if u was already settled: skip it; else mark it settled',
  '    for each edge u → v with weight w:',
  '        if g[u] + w < g[v]:',
  '            g[v] ← g[u] + w; prev[v] ← u; queue v with priority g[v] + h(v)',
  'return g[target], prev',
];

/**
 * Dijkstra with each vertex's priority raised by h(v), an estimate of the
 * remaining distance. Here h is the straight-line distance, which never
 * overestimates when every edge weighs at least its drawn length.
 */
export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const h = (v) => straightLine(graph, v, t);
  const g = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const done = new Uint8Array(n);
  const settled = [];
  const heap = new MinHeap();
  const trace = createTrace(1500);
  let relaxations = 0;

  g[s] = 0;
  heap.push(h(s), s);
  trace.push({ line: 1, frontier: [s], dist: [...g], note: `Start at ${label(graph, s)}. Estimate to target: ${h(s).toFixed(1)}.` });

  while (heap.size) {
    const { value: u } = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    settled.push(u);
    trace.push({
      line: u === t ? 4 : 5,
      current: u,
      settled: [...settled],
      frontier: frontier(heap, done),
      dist: [...g],
      prev: [...prevEdge],
      vars: { 'g(u)': g[u], 'h(u)': +h(u).toFixed(1), 'g+h': +(g[u] + h(u)).toFixed(1) },
      note: u === t ? `Reached the target with g = ${g[u]}.` : `Expand ${label(graph, u)}: g = ${g[u]}, estimate left ${h(u).toFixed(1)}.`,
    });
    if (u === t) break;
    for (const a of adj[u]) {
      relaxations++;
      if (done[a.v]) continue;
      const alt = g[u] + a.w;
      if (alt < g[a.v]) {
        g[a.v] = alt;
        prev[a.v] = u;
        prevEdge[a.v] = a.id;
        heap.push(alt + h(a.v), a.v);
        trace.push({
          line: 8,
          current: u,
          edge: a.id,
          settled: [...settled],
          frontier: frontier(heap, done),
          dist: [...g],
          prev: [...prevEdge],
          note: `${label(graph, a.v)}: g = ${alt}, priority ${(alt + h(a.v)).toFixed(1)}.`,
        });
      }
    }
  }

  const path = pathTo(prev, s, t);
  const warning = admissibilityWarning(graph);
  const result = trace.finish({
    line: 9,
    settled: [...settled],
    dist: [...g],
    prev: [...prevEdge],
    path,
    note: path.length
      ? `Distance ${g[t]}, after expanding ${settled.length} of ${n} vertices.${warning ? ' ' + warning : ''}`
      : `${label(graph, t)} cannot be reached.`,
  });
  return { dist: g, prev, path, distance: g[t], warning, trace: result, stats: { settled: settled.length, relaxations } };
}

/** Straight-line h is admissible if no edge is shorter than its drawn length. */
export function admissibilityWarning(graph) {
  if (hasNegativeEdge(graph)) return 'This graph has a negative edge. A* assumes non-negative weights, so this answer may be wrong.';
  const bad = arcs(graph).some((a) => a.w < straightLine(graph, a.u, a.v) - 1e-9);
  return bad
    ? 'Some edge weighs less than its drawn length, so the straight-line estimate can overestimate and A* may miss the shortest path.'
    : null;
}

function frontier(heap, done) {
  return [...new Set(heap.values().filter((v) => !done[v]))];
}

function label(graph, v) {
  return graph.nodes[v].label ?? String(v);
}
