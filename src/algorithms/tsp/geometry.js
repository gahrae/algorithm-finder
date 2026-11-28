// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for Euclidean TSP on points in the plane.

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Distance matrix, so algorithms don't recompute square roots. */
export function distanceMatrix(points) {
  const n = points.length;
  const d = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      d[i][j] = d[j][i] = dist(points[i], points[j]);
    }
  }
  return d;
}

/** Length of a closed tour given as a list of point indices. */
export function tourLength(tour, d) {
  let total = 0;
  for (let i = 0; i < tour.length; i++) {
    total += d[tour[i]][tour[(i + 1) % tour.length]];
  }
  return total;
}

/** True when `tour` visits each of 0..n-1 exactly once. */
export function isValidTour(tour, n) {
  if (tour.length !== n) return false;
  const seen = new Uint8Array(n);
  for (const v of tour) {
    if (v < 0 || v >= n || seen[v]) return false;
    seen[v] = 1;
  }
  return true;
}

/**
 * Prim's minimum spanning tree in O(n^2), the right choice for a complete
 * graph. Returns the tree's edges in the order they were added and its weight.
 * Any tour minus one edge is a spanning tree, so this weight is a lower bound
 * on the optimal tour length.
 */
export function primMST(d) {
  const n = d.length;
  if (n === 0) return { edges: [], weight: 0 };
  const inTree = new Uint8Array(n);
  const best = new Float64Array(n).fill(Infinity);
  const parent = new Int32Array(n).fill(-1);
  const edges = [];
  let weight = 0;
  best[0] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && (u === -1 || best[v] < best[u])) u = v;
    }
    inTree[u] = 1;
    if (parent[u] !== -1) {
      edges.push([parent[u], u]);
      weight += d[parent[u]][u];
    }
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && d[u][v] < best[v]) {
        best[v] = d[u][v];
        parent[v] = u;
      }
    }
  }
  return { edges, weight };
}
