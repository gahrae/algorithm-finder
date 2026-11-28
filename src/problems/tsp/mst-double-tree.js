// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength, primMST } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'mst-double-tree',
  name: 'MST double tree (2-approximation)',
  exact: false,
  maxN: 3000,
};

export const pseudocode = [
  'T ← a minimum spanning tree of the cities',
  'walk T depth-first from city 0, listing each city when first reached',
  'tour ← that list (skipping repeats = taking shortcuts)',
  'return tour',
];

/**
 * Walking every tree edge twice costs 2·w(T) ≤ 2·OPT. Skipping cities already
 * seen only shortens the walk when distances obey the triangle inequality,
 * which Euclidean distances do.
 */
export function solve(points) {
  const n = points.length;
  const d = distanceMatrix(points);
  const trace = createTrace(1500);
  if (n <= 2) {
    const tour = points.map((_, i) => i);
    return { tour, length: tourLength(tour, d), trace: trace.finish({ tour, line: 4 }), stats: {} };
  }

  const { edges, weight } = primMST(d);
  for (let k = 1; k <= edges.length; k++) {
    if (k === edges.length || k % Math.max(1, Math.floor(n / 25)) === 0) {
      trace.push({
        line: 1,
        edges: edges.slice(0, k),
        vars: { 'tree edges': k },
        note: k === edges.length ? `Spanning tree done, weight ${weight.toFixed(1)}. No tour can be shorter than this.` : 'Growing the minimum spanning tree (Prim).',
      });
    }
  }

  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  // Visit nearer children first; any order gives the 2x guarantee.
  for (let u = 0; u < n; u++) adj[u].sort((a, b) => d[u][a] - d[u][b]);

  const tour = [];
  const seen = new Uint8Array(n);
  const stack = [0];
  while (stack.length) {
    const u = stack.pop();
    if (seen[u]) continue;
    seen[u] = 1;
    tour.push(u);
    trace.push({
      line: 2,
      edges,
      path: [...tour],
      highlight: [u],
      vars: { visiting: u, listed: tour.length },
      note: `Depth-first walk reaches ${u}; it joins the tour.`,
    });
    for (let i = adj[u].length - 1; i >= 0; i--) if (!seen[adj[u][i]]) stack.push(adj[u][i]);
  }

  const length = tourLength(tour, d);
  const result = trace.finish({
    line: 4,
    tour,
    edges,
    vars: { 'tree weight': weight.toFixed(1), length: length.toFixed(1), ratio: (length / weight).toFixed(2) },
    note: `Tour ${length.toFixed(1)} is ${(length / weight).toFixed(2)}× the tree weight, and the guarantee says it is at most 2×.`,
  });
  return { tour, length, trace: result, stats: { mstWeight: weight } };
}
