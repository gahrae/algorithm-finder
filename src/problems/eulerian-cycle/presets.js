// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the Eulerian cycle / Chinese postman page. Each "works
// well" / "falls short" claim links to one of these. Coordinates live in a
// 600 x 400 drawing area. Edges are undirected.

const L = (i) => String.fromCharCode(65 + i);
const nodes = (pts) => pts.map(([x, y], i) => ({ x, y, label: L(i) }));
const len = (pts, u, v) => Math.round(Math.hypot(pts[u][0] - pts[v][0], pts[u][1] - pts[v][1]) / 10);
/** Undirected edges weighted by drawn length / 10, rounded. */
const geo = (pts, pairs) => pairs.map(([u, v]) => ({ u, v, w: len(pts, u, v) }));

/** "Draw the house without lifting your pen": two odd corners, so a trail from one to the other. */
function envelope() {
  const pts = [[170, 340], [430, 340], [430, 170], [170, 170], [300, 50]];
  return { nodes: nodes(pts), edges: geo(pts, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [2, 4]]), directed: false, scale: 0.1 };
}

/** Every degree even. The first loop from A goes round the outside and misses two triangles, which get spliced in. */
function loops() {
  const pts = [[70, 200], [190, 60], [410, 60], [530, 200], [410, 340], [190, 340], [300, 150], [210, 180], [300, 250], [390, 220]];
  // Hexagon A B C D E F, triangle B–G–H hanging off B, triangle E–I–J hanging off E.
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [6, 7], [7, 1], [4, 8], [8, 9], [9, 4]];
  return { nodes: nodes(pts), edges: geo(pts, pairs), directed: false, scale: 0.1 };
}

/**
 * The seven bridges of Königsberg. Land: A (north bank), B (south bank),
 * C (the Kneiphof island), D (the eastern island). Each bridge is a small
 * vertex in the middle of its crossing (E to K), so no two edges overlap.
 */
function konigsberg() {
  const pts = [
    [260, 40], [260, 360], [200, 200], [480, 200],
    [140, 110], [270, 120], [140, 290], [270, 280], [400, 90], [400, 310], [340, 200],
  ];
  const bridge = (land1, b, land2) => [[land1, b], [b, land2]];
  const pairs = [
    ...bridge(0, 4, 2), ...bridge(0, 5, 2), ...bridge(1, 6, 2), ...bridge(1, 7, 2),
    ...bridge(0, 8, 3), ...bridge(1, 9, 3), ...bridge(2, 10, 3),
  ];
  return { nodes: nodes(pts), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 };
}

/** A small street grid for a postman: four odd corners of blocks, so some streets are walked twice. */
function streets() {
  const pts = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) pts.push([90 + c * 140, 70 + r * 130]);
  const pairs = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      if (c < 3) pairs.push([r * 4 + c, r * 4 + c + 1]);
      if (r < 2) pairs.push([r * 4 + c, (r + 1) * 4 + c]);
    }
  const edges = geo(pts, pairs);
  // Make two streets shorter than the rest.
  edges[1].w = 6; // A–E
  edges[edges.length - 2].w = 9;
  return { nodes: nodes(pts), edges, directed: false, scale: 0.1 };
}

/** Seven vertices, every pair joined: all degrees are 6, so an Eulerian cycle exists. */
function complete7() {
  const pts = Array.from({ length: 7 }, (_, i) => [Math.round(300 + 170 * Math.sin((2 * Math.PI * i) / 7)), Math.round(205 - 170 * Math.cos((2 * Math.PI * i) / 7))]);
  const pairs = [];
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) pairs.push([i, j]);
  return { nodes: nodes(pts), edges: geo(pts, pairs), directed: false, scale: 0.1 };
}

/** Two separate loops: every degree is even, but no single walk covers both. */
function twoLoops() {
  const pts = [[80, 120], [230, 80], [180, 300], [380, 110], [530, 90], [560, 280], [400, 320]];
  return { nodes: nodes(pts), edges: geo(pts, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 6], [6, 3]]), directed: false, scale: 0.1 };
}

export const presets = [
  { id: 'envelope', name: 'House (draw without lifting the pen)', input: envelope },
  { id: 'loops', name: 'Loops to splice together', input: loops },
  { id: 'konigsberg', name: 'Seven bridges of Königsberg', input: konigsberg },
  { id: 'streets', name: 'Street grid for a postman', input: streets },
  { id: 'complete-7', name: 'Seven vertices, all joined', input: complete7 },
  { id: 'two-loops', name: 'Two separate loops', input: twoLoops },
];
