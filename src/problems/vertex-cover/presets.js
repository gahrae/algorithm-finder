// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the vertex cover page. Each "works well" / "falls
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

/** One hub joined to six others. */
function star() {
  return graph([[300, 200], ...ring(6, 150)], [1, 2, 3, 4, 5, 6].map((v) => [0, v]));
}

/** Complete bipartite K(3,3): every left vertex joined to every right one. */
function k33() {
  const pts = [[150, 80], [150, 200], [150, 320], [450, 80], [450, 200], [450, 320]];
  const pairs = [];
  for (let a = 0; a < 3; a++) for (let b = 3; b < 6; b++) pairs.push([a, b]);
  return graph(pts, pairs);
}

/**
 * The usual bad case for largest-degree-first. The six bottom vertices
 * cover everything. The top vertices come in groups: one joined to all six,
 * one to five, one to four, two to three each and three to two each. Each
 * time, a top vertex has the largest degree, so greedy takes all eight.
 */
function greedyTrap() {
  const top = Array.from({ length: 8 }, (_, i) => [50 + i * 71, 70]);
  const bottom = Array.from({ length: 6 }, (_, i) => [75 + i * 90, 330]);
  const pairs = [];
  let t = 0;
  for (const d of [6, 5, 4, 3, 2]) {
    for (let j = 0; j < Math.floor(6 / d); j++, t++) for (let k = 0; k < d; k++) pairs.push([t, 8 + j * d + k]);
  }
  return graph([...top, ...bottom], pairs);
}

/** A hub with four legs of two edges each (a tree). */
function spider() {
  const pts = [[300, 200]];
  const pairs = [];
  const dirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  dirs.forEach(([dx, dy], i) => {
    pts.push([300 + dx * 110, 200 + dy * 75], [300 + dx * 230, 200 + dy * 160]);
    pairs.push([0, 1 + 2 * i], [1 + 2 * i, 2 + 2 * i]);
  });
  return graph(pts, pairs);
}

/** The Petersen graph: an outer five-cycle, an inner five-pointed star, and spokes. */
function petersen() {
  const pts = [...ring(5, 165), ...ring(5, 75)];
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5], [i, i + 5], [5 + i, 5 + ((i + 2) % 5)]);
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

/** 30 vertices on a jittered 6 x 5 lattice; nearby pairs joined at random. */
function network() {
  const r = mulberry32(11);
  const pts = [];
  for (let row = 0; row < 5; row++) for (let c = 0; c < 6; c++) pts.push([Math.round(60 + c * 96 + (r() - 0.5) * 40), Math.round(45 + row * 78 + (r() - 0.5) * 30)]);
  const pairs = [];
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++) {
      const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      if (d < 140 && r() < 0.55) pairs.push([a, b]);
    }
  return graph(pts, pairs);
}

/** 50 vertices on a jittered 10 x 5 lattice; nearby pairs joined at random. */
function network50() {
  const r = mulberry32(3);
  const pts = [];
  for (let row = 0; row < 5; row++) for (let c = 0; c < 10; c++) pts.push([Math.round(40 + c * 58 + (r() - 0.5) * 24), Math.round(40 + row * 80 + (r() - 0.5) * 20)]);
  const pairs = [];
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++) {
      const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      if (d < 120 && r() < 0.6) pairs.push([a, b]);
    }
  return graph(pts, pairs);
}

export const presets = [
  { id: 'star', name: 'Star (one hub, six spokes)', input: star },
  { id: 'k33', name: 'Complete bipartite K(3,3)', input: k33 },
  { id: 'greedy-trap', name: 'Trap for largest-degree-first', input: greedyTrap },
  { id: 'spider', name: 'Tree: hub with four legs', input: spider },
  { id: 'petersen', name: 'Petersen graph', input: petersen },
  { id: 'grid', name: '5 × 4 grid', input: grid },
  { id: 'network', name: '30-vertex network', input: network },
  { id: 'network-50', name: '50-vertex network', input: network50 },
];
