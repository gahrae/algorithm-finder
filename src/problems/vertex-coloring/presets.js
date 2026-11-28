// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the vertex colouring page. Each "works well" / "falls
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

/**
 * Crown graph: a1..a4 on top, b1..b4 below, ai joined to every bj with j ≠ i.
 * Listed as a1, b1, a2, b2, ... which is the bad order for greedy colouring.
 */
function crown() {
  const k = 4;
  const nodes = [];
  const pairs = [];
  for (let i = 0; i < k; i++) nodes.push([120 + i * 120, 90], [120 + i * 120, 310]);
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i !== j) pairs.push([2 * i, 2 * j + 1]);
  return graph(nodes, pairs);
}

/** Wheel: a hub joined to every vertex of a 6-cycle. */
function wheel() {
  const nodes = [[300, 200], ...ring(6, 150)];
  const pairs = [];
  for (let i = 1; i <= 6; i++) pairs.push([0, i], [i, (i % 6) + 1]);
  return graph(nodes, pairs);
}

function petersen() {
  const nodes = [...ring(5, 170), ...ring(5, 80)];
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5], [i, i + 5], [i + 5, ((i + 2) % 5) + 5]);
  return graph(nodes, pairs);
}

/** A 7-cycle with three chords, found by search: DSatur needs 4 colours, 3 are enough. */
function dsaturTrap() {
  const nodes = ring(7, 160);
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 5], [1, 3], [4, 6]];
  return graph(nodes, pairs);
}

/**
 * Radio masts: masts closer than a set distance interfere, so they need
 * different frequencies. A seeded random layout.
 */
function masts(n, seed, reach) {
  const r = mulberry32(seed);
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 10000) {
    const p = [30 + r() * 540, 30 + r() * 340];
    if (pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 42)) pts.push(p);
  }
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < reach) pairs.push([i, j]);
  return graph(pts, pairs);
}

export const presets = [
  { id: 'crown', name: 'Crown graph, bad order (8)', input: crown },
  { id: 'wheel', name: 'Wheel (7)', input: wheel },
  { id: 'petersen', name: 'Petersen graph (10)', input: petersen },
  { id: 'dsatur-trap', name: 'Where DSatur slips (7)', input: dsaturTrap },
  { id: 'masts-16', name: '16 radio masts', input: () => masts(16, 16, 150) },
  { id: 'masts-45', name: '45 radio masts', input: () => masts(45, 9, 125) },
  { id: 'masts-55', name: '55 radio masts, dense', input: () => masts(55, 2, 150) },
];
