// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the graph isomorphism page. Each drawing holds two
// graphs: G on the left (x < 300, letters) and H on the right (numbers).
import { mulberry32 } from '../../lib/rng.js';

const ring = (k, r, cx, cy = 205, turn = -Math.PI / 2) => Array.from({ length: k }, (_, i) => [cx + r * Math.cos(turn + (2 * Math.PI * i) / k), cy + r * Math.sin(turn + (2 * Math.PI * i) / k)]);
const letter = (i) => String.fromCharCode(65 + i);

/** Put G (positions gPos, edges gPairs) on the left and H on the right. */
function pair(gPos, gPairs, hPos, hPairs) {
  const nodes = [...gPos.map(([x, y], i) => ({ x: Math.round(x), y: Math.round(y), label: letter(i) })), ...hPos.map(([x, y], i) => ({ x: Math.round(x), y: Math.round(y), label: String(i + 1) }))];
  const k = gPos.length;
  const edges = [...gPairs.map(([u, v]) => ({ u, v, w: 1 })), ...hPairs.map(([u, v]) => ({ u: u + k, v: v + k, w: 1 }))];
  return { nodes, edges, directed: false, scale: 0 };
}

/** H is G with its vertices shuffled and drawn on a circle: isomorphic, but it doesn't look it. */
function shuffledCopy(gPos, gPairs, seed, radius = 120) {
  const r = mulberry32(seed);
  const n = gPos.length;
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return pair(gPos, gPairs, ring(n, radius, 450), gPairs.map(([u, v]) => [perm[u], perm[v]]));
}

// The cube: two squares joined corner to corner.
const cubePos = [[60, 90], [240, 90], [240, 320], [60, 320], [110, 160], [190, 160], [190, 250], [110, 250]];
const cubePairs = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

/** A hexagon and two triangles: both 2-regular with 6 vertices and 6 edges. */
function hexagonTriangles() {
  return pair(ring(6, 110, 150), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]], [[400, 110], [340, 210], [460, 210], [440, 300], [560, 300], [500, 390 - 10]], [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]]);
}

/** Same counts (8 vertices, 9 edges) but different degrees: a "ladder" and a star-like tree plus a cycle. */
function differentDegrees() {
  const gPos = [[50, 110], [130, 110], [210, 110], [270, 110], [50, 300], [130, 300], [210, 300], [270, 300]];
  const gPairs = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [1, 5], [2, 6]];
  const hPos = [[450, 200], ...ring(7, 125, 450, 205)];
  const hPairs = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7]];
  return pair(gPos, gPairs, hPos, hPairs);
}

/** The Petersen graph, and a shuffled copy. Every vertex has degree 3. */
function petersen() {
  const outer = ring(5, 115, 150);
  const inner = ring(5, 55, 150);
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5], [i, i + 5], [i + 5, ((i + 2) % 5) + 5]);
  return shuffledCopy([...outer, ...inner], pairs, 4);
}

/** A random graph with 12 vertices, and a shuffled copy. */
function random12() {
  const r = mulberry32(21);
  const pos = [];
  while (pos.length < 12) {
    const p = [30 + r() * 240, 40 + r() * 330];
    if (pos.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 55)) pos.push(p);
  }
  const pairs = [];
  for (let u = 0; u < 12; u++) for (let v = u + 1; v < 12; v++) if (r() < 0.3) pairs.push([u, v]);
  return shuffledCopy(pos, pairs, 8, 130);
}

/**
 * The 4 × 4 rook's graph (left) and the Shrikhande graph (right). Both have
 * 16 vertices, 48 edges and degree 6 everywhere, and every two vertices have
 * exactly two common neighbours, yet they are not isomorphic.
 */
function rookShrikhande() {
  const grid = (cx) => Array.from({ length: 16 }, (_, a) => [cx - 115 + (a & 3) * 74 + (a >> 2) * 9, 60 + (a >> 2) * 92 + (a & 3) * 7]);
  const rook = [];
  const shrikhande = [];
  const steps = [[0, 1], [0, 3], [1, 0], [3, 0], [1, 1], [3, 3]];
  for (let a = 0; a < 16; a++)
    for (let b = a + 1; b < 16; b++) {
      const [i, j, k, l] = [a >> 2, a & 3, b >> 2, b & 3];
      if (i === k || j === l) rook.push([a, b]);
      if (steps.some(([x, y]) => x === (k - i + 4) % 4 && y === (l - j + 4) % 4)) shrikhande.push([a, b]);
    }
  return pair(grid(150), rook, grid(450), shrikhande);
}

export const presets = [
  { id: 'cube', name: 'Cube, drawn two ways', input: () => shuffledCopy(cubePos, cubePairs, 3) },
  { id: 'hexagon-triangles', name: 'Hexagon vs two triangles', input: hexagonTriangles },
  { id: 'different-degrees', name: 'Same counts, different degrees', input: differentDegrees },
  { id: 'petersen', name: 'Petersen graph, shuffled', input: petersen },
  { id: 'random-12', name: 'Random graph (12), shuffled', input: random12 },
  { id: 'rook-shrikhande', name: "Rook's graph vs Shrikhande graph", input: rookShrikhande },
];
