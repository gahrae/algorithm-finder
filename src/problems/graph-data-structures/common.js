// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared parts of the three graph representations. Each one is built from
// the input graph, then used for the same two jobs: a breadth-first search
// from the start vertex s (which needs "list the neighbours of v"), and the
// question "is there an edge from s to t?". Only the representation differs.

const name = (g, v) => g.nodes[v]?.label ?? String(v);

/** Reference answers: vertices reachable from s, and whether s-t is an edge. */
export function reference(g, s, t) {
  const n = g.nodes.length;
  const adj = Array.from({ length: n }, () => []);
  for (const e of g.edges) {
    adj[e.u].push(e.v);
    if (!g.directed) adj[e.v].push(e.u);
  }
  const seen = new Array(n).fill(false);
  const reached = [];
  if (s >= 0 && s < n) {
    seen[s] = true;
    const q = [s];
    while (q.length) {
      const v = q.shift();
      reached.push(v);
      for (const w of adj[v]) if (!seen[w]) (seen[w] = true), q.push(w);
    }
  }
  const adjacent = g.edges.some((e) => (e.u === s && e.v === t) || (!g.directed && e.u === t && e.v === s));
  return { reached: reached.sort((a, b) => a - b), adjacent };
}

/**
 * Breadth-first search from s, given a function that lists v's neighbours
 * (and counts what it reads). Pushes one trace step per vertex taken from the queue.
 */
export function bfs(g, s, neighbours, step) {
  const n = g.nodes.length;
  const order = [];
  if (!(s >= 0 && s < n)) return order;
  const seen = new Array(n).fill(false);
  seen[s] = true;
  const q = [s];
  while (q.length) {
    const v = q.shift();
    order.push(v);
    const found = neighbours(v);
    const fresh = [];
    for (const w of found) if (!seen[w]) (seen[w] = true), q.push(w), fresh.push(w);
    step(v, found, fresh, [...q], [...order]);
  }
  return order;
}

export function nodeLabels(g, order) {
  const out = {};
  order.forEach((v, i) => (out[v] = `#${i + 1}`));
  return out;
}

export function summary(memory, bfsSteps, testSteps, adjacent, reached) {
  return { 'Memory (cells)': memory, 'BFS reads': bfsSteps, 'Edge test reads': testSteps, 'Edge s–t?': adjacent ? 'yes' : 'no', Reached: reached };
}

export { name };
