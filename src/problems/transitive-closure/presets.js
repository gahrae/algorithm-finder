// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the transitive closure page. Each claim links to one.
// Coordinates live in a 600 x 400 drawing area. All graphs are directed and
// unweighted (every w is 1).

const L = 'ABCDEFGHIJKLMNOP';
const nodes = (pts) => pts.map(([x, y], i) => ({ x, y, label: L[i] }));
const edges = (pairs) => pairs.map(([u, v]) => ({ u, v, w: 1 }));
const graph = (pts, pairs) => ({ nodes: nodes(pts), edges: edges(pairs), directed: true, scale: 0.1 });

/** Course prerequisites with some links that are implied by others. */
function prerequisites() {
  return graph(
    [[70, 200], [210, 90], [210, 310], [340, 200], [470, 90], [545, 290], [330, 360]],
    [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [3, 4], [1, 4], [4, 5], [3, 5], [2, 6], [6, 5], [0, 5]],
  );
}

/** A long chain: A → B → ... → J. Sparse, but every earlier vertex reaches every later one. */
function chain() {
  const pts = [];
  for (let i = 0; i < 10; i++) pts.push([50 + i * 55, i % 2 ? 140 : 260]);
  return graph(pts, Array.from({ length: 9 }, (_, i) => [i, i + 1]));
}

/** Every pair joined, always from the earlier letter to the later one. */
function dense() {
  const n = 7;
  const pts = Array.from({ length: n }, (_, i) => [300 + 170 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), 200 + 170 * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)].map(Math.round));
  const pairs = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) pairs.push([u, v]);
  return graph(pts, pairs);
}

/** A loop A → B → C → A feeding a short tail. */
function cycle() {
  return graph(
    [[90, 110], [250, 60], [200, 250], [360, 260], [480, 160], [540, 330]],
    [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [3, 5], [2, 4]],
  );
}

export const presets = [
  { id: 'prerequisites', name: 'Course prerequisites', input: prerequisites },
  { id: 'chain', name: 'Long chain (sparse)', input: chain },
  { id: 'dense', name: 'Dense DAG (every pair joined)', input: dense },
  { id: 'cycle', name: 'Graph with a cycle', input: cycle },
];
