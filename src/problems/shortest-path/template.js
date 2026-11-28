// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Starting code and reference notes for the draft page (/author/).

export const codeTemplate = `// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, pathTo } from './graph.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'my-algorithm',
  name: 'My algorithm',
  weights: 'non-negative only', // shown on the page
};

export const pseudocode = [
  'dist[s] ← 0; every other dist ← ∞',
  'repeat until nothing changes:',
  '    for each edge u → v with weight w:',
  '        if dist[u] + w < dist[v]: dist[v] ← dist[u] + w; prev[v] ← u',
  'return dist, prev',
];

export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1); // edge ids, so the view can draw the tree
  const trace = createTrace(1500);
  let relaxations = 0;

  dist[s] = 0;
  trace.push({ line: 1, dist: [...dist], note: 'Start.' });
  for (let changed = true, round = 0; changed && round < n; round++) {
    changed = false;
    for (let u = 0; u < n; u++) {
      for (const a of adj[u]) {
        relaxations++;
        if (dist[u] + a.w < dist[a.v]) {
          dist[a.v] = dist[u] + a.w;
          prev[a.v] = u;
          prevEdge[a.v] = a.id;
          changed = true;
          trace.push({ line: 4, current: u, edge: a.id, dist: [...dist], prev: [...prevEdge], note: \`\${a.v} improves to \${dist[a.v]}.\` });
        }
      }
    }
  }

  const path = pathTo(prev, s, t);
  return {
    dist,
    prev,
    path,
    distance: dist[t],
    trace: trace.finish({ line: 5, dist: [...dist], prev: [...prevEdge], path, note: \`Distance \${dist[t]}.\` }),
    stats: { relaxations },
  };
}
`;

export const codeNotes = {
    signature: 'solve(graph, s, t) where graph is { nodes: [{ x, y, label }], edges: [{ u, v, w }], directed }',
    returns: ['dist: distance to every vertex (Infinity if unreachable)', 'prev: previous vertex on the best path (-1 if none)', 'path: vertex list from s to t ([] if unreachable)', 'distance: dist[t]', 'trace: from createTrace(), ended with trace.finish(...)', 'stats: { settled, relaxations } are shown in the results table', 'optional: warning, negativeCycle, hops, or { error: "message" }'],
    step: ['line: pseudocode line (1-based) being run', 'note: one sentence shown under the picture', 'vars: { name: value }', 'dist: copy of the distance array', 'prev: copy of the predecessor EDGE ids (draws the tree)', 'current: vertex being processed', 'edge: edge id being relaxed', 'settled / frontier: vertex lists', 'path: final path', 'cycle: vertices on a negative cycle', 'order: vertices in processing order'],
    helpers: ['./graph.js: arcs, adjacency (arcs carry id, u, v, w), hasNegativeEdge, straightLine, pathTo, pathWeight', '../../lib/heap.js: MinHeap (push(key, value), pop(), size)', '../../lib/trace.js: createTrace'],
  };
