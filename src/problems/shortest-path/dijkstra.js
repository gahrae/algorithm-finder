// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, pathTo, hasNegativeEdge } from './graph.js';
import { MinHeap } from '../../lib/heap.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'dijkstra',
  name: "Dijkstra's algorithm",
  weights: 'non-negative only',
};

export const pseudocode = [
  'dist[s] ← 0; every other dist ← ∞; put s in a priority queue',
  'while the queue is not empty:',
  '    u ← remove the queued vertex with the smallest dist',
  '    if u was already settled: skip it',
  '    mark u settled (its dist is now final)',
  '    for each edge u → v with weight w:',
  '        if dist[u] + w < dist[v]:',
  '            dist[v] ← dist[u] + w; prev[v] ← u; queue v',
  'return dist, prev',
];

/**
 * The textbook "settle each vertex once" version with a binary heap and lazy
 * deletion: O(E log V). Settling once is what makes it fast, and also what
 * makes it wrong when an edge weight is negative.
 */
export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const done = new Uint8Array(n);
  const settled = [];
  const heap = new MinHeap();
  const trace = createTrace(1500);
  let relaxations = 0;

  dist[s] = 0;
  heap.push(0, s);
  trace.push({ line: 1, frontier: [s], dist: [...dist], note: `Start at ${label(graph, s)} with distance 0.` });

  while (heap.size) {
    const { value: u } = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    settled.push(u);
    trace.push({
      line: 5,
      current: u,
      settled: [...settled],
      frontier: frontier(heap, done),
      dist: [...dist],
      prev: [...prevEdge],
      note: `Settle ${label(graph, u)} at distance ${dist[u]}; nothing queued is closer.`,
    });
    if (u === t) break;
    for (const a of adj[u]) {
      relaxations++;
      if (done[a.v]) continue;
      const alt = dist[u] + a.w;
      if (alt < dist[a.v]) {
        dist[a.v] = alt;
        prev[a.v] = u;
        prevEdge[a.v] = a.id;
        heap.push(alt, a.v);
        trace.push({
          line: 8,
          current: u,
          edge: a.id,
          settled: [...settled],
          frontier: frontier(heap, done),
          dist: [...dist],
          prev: [...prevEdge],
          note: `Shorter way to ${label(graph, a.v)}: ${alt} via ${label(graph, u)}.`,
        });
      }
    }
  }

  const path = pathTo(prev, s, t);
  const warn = hasNegativeEdge(graph)
    ? 'This graph has a negative edge, so a settled distance may not be final and this answer may be wrong.'
    : null;
  const result = trace.finish({
    line: 9,
    settled: [...settled],
    dist: [...dist],
    prev: [...prevEdge],
    path,
    note: path.length ? `Distance to ${label(graph, t)}: ${dist[t]}.${warn ? ' ' + warn : ''}` : `${label(graph, t)} cannot be reached.`,
  });
  return { dist, prev, path, distance: dist[t], warning: warn, trace: result, stats: { settled: settled.length, relaxations } };
}

function frontier(heap, done) {
  return [...new Set(heap.values().filter((v) => !done[v]))];
}

function label(graph, v) {
  return graph.nodes[v].label ?? String(v);
}
