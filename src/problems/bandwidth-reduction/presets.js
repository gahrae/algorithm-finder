// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example graphs (the non-zero pattern of a symmetric sparse matrix), drawn
// in a 600 x 400 area. Each "works well" / "falls short" claim links to one
// of these. Vertex numbers are shuffled so the order as given is poor.
import { mulberry32 } from '../../lib/rng.js';

const label = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));

/** Renumber the vertices in a seeded random order (positions stay put). */
function shuffled(nodes, edges, seed) {
  const r = mulberry32(seed);
  const perm = nodes.map((_, i) => i);
  for (let i = perm.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  // perm[old] = new index
  const out = new Array(nodes.length);
  nodes.forEach((p, i) => (out[perm[i]] = { x: p.x, y: p.y }));
  out.forEach((p, i) => (p.label = label(i)));
  return { nodes: out, edges: edges.map(([u, v]) => ({ u: perm[u], v: perm[v], w: 1 })), directed: false };
}

function gridGraph(rows, cols, seed) {
  const nodes = [];
  const edges = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push({ x: Math.round(80 + (c * 440) / Math.max(1, cols - 1)), y: Math.round(70 + (r * 260) / Math.max(1, rows - 1)) });
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) edges.push([i, i + 1]);
      if (r + 1 < rows) edges.push([i, i + cols]);
    }
  return shuffled(nodes, edges, seed);
}

export const presets = [
  {
    id: 'scrambled-path',
    name: 'A chain of 8, numbered at random',
    input: () => shuffled(Array.from({ length: 8 }, (_, i) => ({ x: 60 + i * 68, y: i % 2 ? 160 : 240 })), Array.from({ length: 7 }, (_, i) => [i, i + 1]), 3),
  },
  { id: 'grid-3x4', name: '3 × 4 grid (a small mesh)', input: () => gridGraph(3, 4, 5) },
  {
    id: 'star',
    name: 'A star: one hub, 8 spokes',
    input: () => shuffled([{ x: 300, y: 200 }, ...Array.from({ length: 8 }, (_, i) => ({ x: Math.round(300 + 150 * Math.cos((i * Math.PI) / 4)), y: Math.round(200 + 150 * Math.sin((i * Math.PI) / 4)) }))], Array.from({ length: 8 }, (_, i) => [0, i + 1]), 7),
  },
  {
    id: 'strip-10',
    name: 'Triangulated strip of 10',
    input: () => shuffled(Array.from({ length: 10 }, (_, i) => ({ x: 70 + Math.floor(i / 2) * 115, y: i % 2 ? 280 : 120 })), [...Array.from({ length: 8 }, (_, i) => [i, i + 2]), ...Array.from({ length: 9 }, (_, i) => [i, i + 1])], 9),
  },
  {
    id: 'two-parts',
    name: 'Two separate pieces',
    input: () => shuffled([{ x: 80, y: 120 }, { x: 180, y: 80 }, { x: 200, y: 200 }, { x: 100, y: 280 }, { x: 380, y: 120 }, { x: 480, y: 80 }, { x: 520, y: 220 }, { x: 420, y: 300 }], [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [4, 5], [5, 6], [6, 7]], 11),
  },
  { id: 'grid-5x6', name: '5 × 6 grid (30 vertices)', input: () => gridGraph(5, 6, 13) },
];
