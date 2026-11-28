// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, pathTo, pathWeight } from './graph.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'bfs',
  name: 'Breadth-first search',
  weights: 'ignored (every edge counts as 1)',
};

export const pseudocode = [
  'dist[s] ← 0; every other dist ← ∞; queue ← [s]',
  'while queue is not empty:',
  '    u ← take the front of the queue',
  '    for each edge u → v:',
  '        if dist[v] = ∞:',
  '            dist[v] ← dist[u] + 1; prev[v] ← u; add v to the back',
  'return dist, prev',
];

/** Fewest edges from s. O(V + E). Weights are ignored on purpose. */
export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const trace = createTrace(1500);
  const settled = [];
  let relaxations = 0;

  dist[s] = 0;
  const queue = [s];
  let head = 0;
  trace.push({ line: 1, frontier: [s], dist: [...dist], note: `Start at ${label(graph, s)}.` });

  while (head < queue.length) {
    const u = queue[head++];
    settled.push(u);
    trace.push({
      line: 3,
      current: u,
      settled: [...settled],
      frontier: queue.slice(head),
      dist: [...dist],
      prev: [...prevEdge],
      note: `Take ${label(graph, u)} (${dist[u]} edge${dist[u] === 1 ? '' : 's'} from the start).`,
    });
    if (u === t) break; // first time t leaves the queue its hop count is final
    for (const a of adj[u]) {
      relaxations++;
      if (dist[a.v] === Infinity) {
        dist[a.v] = dist[u] + 1;
        prev[a.v] = u;
        prevEdge[a.v] = a.id;
        queue.push(a.v);
        trace.push({
          line: 6,
          current: u,
          edge: a.id,
          settled: [...settled],
          frontier: queue.slice(head),
          dist: [...dist],
          prev: [...prevEdge],
          note: `Discover ${label(graph, a.v)} at ${dist[a.v]} edges.`,
        });
      }
    }
  }

  const path = pathTo(prev, s, t);
  const weight = pathWeight(graph, path);
  const result = trace.finish({
    line: 7,
    settled: [...settled],
    dist: [...dist],
    prev: [...prevEdge],
    path,
    note: path.length
      ? `Fewest edges to ${label(graph, t)}: ${path.length - 1}. Total weight of that path: ${weight}.`
      : `${label(graph, t)} cannot be reached.`,
  });
  return { dist, prev, path, distance: weight, hops: path.length ? path.length - 1 : Infinity, trace: result, stats: { settled: settled.length, relaxations } };
}

function label(graph, v) {
  return graph.nodes[v].label ?? String(v);
}
