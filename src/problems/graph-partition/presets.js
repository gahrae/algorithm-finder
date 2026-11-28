// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the graph partition page. Each "works well" / "falls
// short" claim links to one of these. Coordinates live in a 600 x 400 area.
import { mulberry32 } from '../../lib/rng.js';

const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));
const graph = (pts, pairs) => ({
  nodes: pts.map(([x, y], i) => ({ x, y, label: L(i) })),
  edges: pairs.map(([u, v]) => ({ u, v, w: 1 })),
  directed: false,
  scale: 0.1,
});
const ring = (k, r, cx = 300, cy = 200, turn = -Math.PI / 2) => Array.from({ length: k }, (_, i) => [Math.round(cx + r * Math.cos(turn + (2 * Math.PI * i) / k)), Math.round(cy + r * Math.sin(turn + (2 * Math.PI * i) / k))]);

/**
 * Two groups of six, each joined by most of its possible edges, linked by
 * two edges. The vertices are listed alternately from the two groups, so the
 * input-order starting split mixes them.
 */
function twoClusters() {
  const left = ring(6, 95, 150, 200);
  const right = ring(6, 95, 450, 200);
  const pts = [];
  for (let i = 0; i < 6; i++) pts.push(left[i], right[i]);
  const r = mulberry32(4);
  const pairs = [];
  for (const g of [0, 1])
    for (let a = 0; a < 6; a++)
      for (let b = a + 1; b < 6; b++) if (b === a + 1 || (a === 0 && b === 5) || r() < 0.5) pairs.push([2 * a + g, 2 * b + g]);
  pairs.push([2 * 1, 2 * 4 + 1], [2 * 2, 2 * 5 + 1]);
  return graph(pts, pairs);
}

/** The six-vertex example from Wikipedia: a group of four all joined, a pair, and one edge between them. */
function cliqueAndPair() {
  const pts = [[120, 110], [120, 290], [260, 290], [260, 110], [400, 200], [530, 200]];
  return graph(pts, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5]]);
}

/** A ladder: two rails of eight vertices joined by rungs. */
function ladder() {
  const pts = [];
  const pairs = [];
  for (let i = 0; i < 8; i++) pts.push([60 + i * 68, 130], [60 + i * 68, 270]);
  for (let i = 0; i < 8; i++) {
    pairs.push([2 * i, 2 * i + 1]);
    if (i < 7) pairs.push([2 * i, 2 * i + 2], [2 * i + 1, 2 * i + 3]);
  }
  return graph(pts, pairs);
}

/** A 5 x 4 grid. */
function grid() {
  const pts = [];
  const pairs = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) pts.push([100 + c * 100, 50 + r * 100]);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      const v = r * 5 + c;
      if (c < 4) pairs.push([v, v + 1]);
      if (r < 3) pairs.push([v, v + 5]);
    }
  return graph(pts, pairs);
}

/** Random geometric-style graph: n points on a jittered lattice, nearby pairs joined at random. */
function network(cols, rows, seed, reach, p) {
  const r = mulberry32(seed);
  const pts = [];
  const dx = 520 / (cols - 1);
  const dy = 320 / (rows - 1);
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) pts.push([Math.round(40 + c * dx + (r() - 0.5) * 0.4 * dx), Math.round(40 + row * dy + (r() - 0.5) * 0.4 * dy)]);
  const pairs = [];
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++) {
      const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      if (d < reach && r() < p) pairs.push([a, b]);
    }
  // Keep every vertex clear of the edge of the drawing (after choosing edges, so the graph is unchanged).
  return graph(pts.map(([x, y]) => [Math.min(580, Math.max(20, x)), Math.min(380, Math.max(20, y))]), pairs);
}

export const presets = [
  { id: 'two-clusters', name: 'Two groups, listed alternately', input: twoClusters },
  { id: 'clique-and-pair', name: 'Four together, two apart', input: cliqueAndPair },
  { id: 'ladder', name: 'Ladder (16 vertices)', input: ladder },
  { id: 'grid', name: '5 × 4 grid', input: grid },
  { id: 'kl-stuck', name: '20-vertex network A', input: () => network(5, 4, 12, 190, 0.6) },
  { id: 'spectral-miss', name: '20-vertex network B', input: () => network(5, 4, 5, 250, 0.45) },
  { id: 'network-40', name: '40-vertex network', input: () => network(8, 5, 9, 120, 0.6) },
];
