// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the graph drawing page. Most start from a deliberately
// messy drawing, which the force-directed methods then try to untangle.
// Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const letter = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));

/** n vertices at seeded random spots in the 600 x 400 area. */
function scattered(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(40 + r() * 520), y: Math.round(40 + r() * 320), label: letter(i) }));
}

const graph = (nodes, pairs) => ({ nodes, edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });

/** A 3 x 4 grid of streets, drawn in a tangle. */
function grid() {
  const pairs = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      const v = r * 4 + c;
      if (c < 3) pairs.push([v, v + 1]);
      if (r < 2) pairs.push([v, v + 4]);
    }
  return graph(scattered(12, 7), pairs);
}

/** A cube, drawn in a tangle. */
function cube() {
  return graph(scattered(8, 3), [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]);
}

/** A ring of ten, numbered round the ring but drawn in a tangle. */
function ring() {
  return graph(scattered(10, 11), Array.from({ length: 10 }, (_, i) => [i, (i + 1) % 10]));
}

/** Two tight groups of five joined by one edge; the groups' members alternate in the vertex order. */
function groups() {
  const a = [0, 2, 4, 6, 8];
  const b = [1, 3, 5, 7, 9];
  const pairs = [];
  for (const g of [a, b]) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) pairs.push([g[i], g[j]]);
  pairs.push([8, 9]);
  return graph(scattered(10, 5), pairs);
}

/** A tree with 13 vertices, drawn in a tangle. */
function tree() {
  const parent = [-1, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 6, 8];
  return graph(scattered(13, 9), parent.map((p, v) => [p, v]).filter(([p]) => p >= 0));
}

export const presets = [
  { id: 'grid', name: 'Grid of streets, tangled', input: grid },
  { id: 'cube', name: 'Cube, tangled', input: cube },
  { id: 'ring', name: 'Ring of ten, tangled', input: ring },
  { id: 'groups', name: 'Two groups joined by one edge', input: groups },
  { id: 'tree', name: 'Tree of 13, tangled', input: tree },
];
