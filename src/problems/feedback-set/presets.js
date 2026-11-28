// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the feedback set page. Each "works well" / "falls
// short" claim links to one of these. Coordinates live in a 600 x 400 area.
import { mulberry32 } from '../../lib/rng.js';

const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));
const graph = (nodes, pairs) => ({
  nodes: nodes.map(([x, y], i) => ({ x: Math.round(x), y: Math.round(y), label: L(i) })),
  edges: pairs.map(([u, v]) => ({ u, v, w: 1 })),
  directed: false,
  scale: 0,
});
const ring = (k, r, cx = 300, cy = 200, turn = -Math.PI / 2) => Array.from({ length: k }, (_, i) => [cx + r * Math.cos(turn + (2 * Math.PI * i) / k), cy + r * Math.sin(turn + (2 * Math.PI * i) / k)]);

function grid(cols, rows) {
  const nodes = [];
  const pairs = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push([90 + c * (420 / (cols - 1)), 70 + r * (260 / (rows - 1))]);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols) pairs.push([r * cols + c, r * cols + c + 1]);
      if (r + 1 < rows) pairs.push([r * cols + c, (r + 1) * cols + c]);
    }
  return graph(nodes, pairs);
}

function complete(n) {
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  return graph(ring(n, 150), pairs);
}

/** A tree with a few cycles hanging off it. */
function branches() {
  const nodes = [[300, 60], [170, 150], [430, 150], [100, 260], [230, 260], [370, 260], [500, 260], [60, 360], [160, 360], [430, 360], [540, 360]];
  const pairs = [[0, 1], [0, 2], [1, 3], [1, 4], [3, 4], [2, 5], [2, 6], [5, 6], [3, 7], [3, 8], [7, 8], [6, 9], [6, 10], [9, 10]];
  return graph(nodes, pairs);
}

/** A seeded random network: nearby points are linked. */
function network(n, seed, reach) {
  const r = mulberry32(seed);
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 10000) {
    const p = [30 + r() * 540, 30 + r() * 340];
    if (pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 50)) pts.push(p);
  }
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < reach) pairs.push([i, j]);
  return graph(pts, pairs);
}

export const presets = [
  { id: 'k5', name: 'Complete graph on 5', input: () => complete(5) },
  { id: 'grid', name: '4 × 3 grid', input: () => grid(4, 3) },
  { id: 'branches', name: 'Tree with cycles on its branches', input: branches },
  { id: 'network-16', name: 'Network, 16 vertices', input: () => network(16, 12, 150) },
  { id: 'network-40', name: 'Network, 40 vertices', input: () => network(40, 6, 120) },
];
