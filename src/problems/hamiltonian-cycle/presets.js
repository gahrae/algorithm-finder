// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the Hamiltonian cycle page. Each "works well" / "falls
// short" claim links to one of these. Coordinates live in a 600 x 400 area.

const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));
const graph = (pts, pairs) => ({
  nodes: pts.map(([x, y], i) => ({ x, y, label: L(i) })),
  edges: pairs.map(([u, v]) => ({ u, v, w: 1 })),
  directed: false,
  scale: 0.1,
});
const ring = (k, r, cx = 300, cy = 200, turn = -Math.PI / 2) => Array.from({ length: k }, (_, i) => [Math.round(cx + r * Math.cos(turn + (2 * Math.PI * i) / k)), Math.round(cy + r * Math.sin(turn + (2 * Math.PI * i) / k))]);

/** Generalised Petersen graph GP(k, 2): an outer k-cycle, spokes, and inner edges i to i + 2. */
function gp(k, outer, inner) {
  const pts = [...ring(k, outer), ...ring(k, inner)];
  const pairs = [];
  for (let i = 0; i < k; i++) pairs.push([i, (i + 1) % k], [i, k + i], [k + i, k + ((i + 2) % k)]);
  return graph(pts, pairs);
}

/** The dodecahedron, the board of Hamilton's icosian game (20 vertices). */
const dodecahedron = () => gp(10, 180, 95);

/** The Petersen graph (10 vertices, no Hamiltonian cycle). */
const petersen = () => gp(5, 170, 80);

/** A 4 x 4 grid. */
function grid() {
  const pts = [];
  const pairs = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) pts.push([150 + c * 100, 50 + r * 100]);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const v = r * 4 + c;
      if (c < 3) pairs.push([v, v + 1]);
      if (r < 3) pairs.push([v, v + 4]);
    }
  return graph(pts, pairs);
}

/**
 * Seven vertices with a Hamiltonian cycle (D A E F B C G, around the
 * outside) that Warnsdorff's rule never finds, from any start.
 */
function warnsdorffTrap() {
  const order = [3, 0, 4, 5, 1, 2, 6];
  const pos = ring(7, 165);
  const pts = [];
  order.forEach((v, i) => (pts[v] = pos[i]));
  return graph(pts, [[0, 1], [0, 2], [0, 3], [0, 4], [0, 6], [1, 2], [1, 4], [1, 5], [1, 6], [2, 6], [3, 6], [4, 5]]);
}

/** 12 vertices on a circle, each joined to the three nearest on each side: every degree is 6 = n/2. */
function dense() {
  const pairs = [];
  for (let i = 0; i < 12; i++) for (const d of [1, 2, 3]) pairs.push([i, (i + d) % 12]);
  return graph(ring(12, 170), pairs);
}

/** A complete graph on eight vertices, plus a ninth vertex I hanging off C by a single edge. */
function pendant() {
  const pts = [...ring(8, 140, 260, 200), [520, 200]];
  const pairs = [];
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) pairs.push([a, b]);
  pairs.push([2, 8]);
  return graph(pts, pairs);
}

export const presets = [
  { id: 'dodecahedron', name: "Hamilton's dodecahedron (20)", input: dodecahedron },
  { id: 'petersen', name: 'Petersen graph (no cycle)', input: petersen },
  { id: 'grid', name: '4 × 4 grid', input: grid },
  { id: 'warnsdorff-trap', name: "Trap for Warnsdorff's rule", input: warnsdorffTrap },
  { id: 'dense', name: 'Dense: every degree n/2', input: dense },
  { id: 'pendant', name: 'One vertex with a single edge', input: pendant },
];
