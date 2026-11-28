// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the clique page. Each "works well" / "falls short"
// claim links to one of these. Coordinates live in a 600 x 400 area.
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
 * Twelve friends. A, B, C, D and E all know each other; the others form
 * smaller overlapping groups.
 */
function friends() {
  const pts = [[110, 90], [230, 60], [250, 180], [130, 230], [60, 160], [370, 80], [480, 60], [540, 170], [420, 200], [330, 300], [460, 330], [200, 340]];
  const pairs = [
    [0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4],
    [1, 5], [2, 5], [5, 6], [5, 8], [6, 7], [6, 8], [7, 8], [8, 9], [2, 9], [9, 10], [8, 10], [9, 11], [3, 11], [7, 10],
  ];
  return graph(pts, pairs);
}

/**
 * A trap for the greedy method. A is joined to eight vertices that pair up
 * into triangles with it, so it has the most neighbours. The four vertices
 * on the right form a clique of four, but none has more than four neighbours.
 */
function hub() {
  const pts = [[200, 200], ...ring(8, 150, 200, 200, -Math.PI / 2 + Math.PI / 8), [440, 110], [560, 110], [560, 290], [440, 290]];
  const pairs = [];
  for (let i = 1; i <= 8; i++) pairs.push([0, i]);
  for (let i = 1; i <= 8; i += 2) pairs.push([i, i + 1]);
  for (let a = 9; a < 13; a++) for (let b = a + 1; b < 13; b++) pairs.push([a, b]);
  pairs.push([2, 9], [3, 12]);
  return graph(pts, pairs);
}

/**
 * Four groups of three; every vertex is joined to every vertex outside its
 * own group. That gives 3 × 3 × 3 × 3 = 81 maximal cliques, the most any
 * 12-vertex graph can have.
 */
function moonMoser() {
  const centres = [[150, 100], [450, 100], [450, 300], [150, 300]];
  const pts = [];
  for (const [cx, cy] of centres) pts.push(...ring(3, 45, cx, cy));
  const pairs = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) if (Math.floor(a / 3) !== Math.floor(b / 3)) pairs.push([a, b]);
  return graph(pts, pairs);
}

/** 20 vertices on a circle; each pair joined with probability one half. */
function random20() {
  const r = mulberry32(7);
  const pts = ring(20, 170);
  const pairs = [];
  for (let a = 0; a < 20; a++) for (let b = a + 1; b < 20; b++) if (r() < 0.5) pairs.push([a, b]);
  return graph(pts, pairs);
}

/** 40 vertices on a jittered 8 x 5 lattice; nearby pairs joined at random. */
function network() {
  const r = mulberry32(5);
  const pts = [];
  for (let row = 0; row < 5; row++) for (let c = 0; c < 8; c++) pts.push([Math.round(45 + c * 73 + (r() - 0.5) * 30), Math.round(40 + row * 80 + (r() - 0.5) * 24)]);
  const pairs = [];
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++) {
      const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      if (d < 165 && r() < 0.6) pairs.push([a, b]);
    }
  return graph(pts, pairs);
}

export const presets = [
  { id: 'friends', name: 'Twelve friends', input: friends },
  { id: 'hub', name: 'Trap for greedy (popular hub)', input: hub },
  { id: 'moon-moser', name: 'Most maximal cliques (12 vertices)', input: moonMoser },
  { id: 'random-20', name: '20 vertices, half the pairs joined', input: random20 },
  { id: 'network', name: '40-vertex network', input: network },
];
