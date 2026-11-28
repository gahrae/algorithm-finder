// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the connectivity page (undirected, unweighted).
// Each "works well" / "falls short" claim links to one of these.
// Coordinates live in a 600 x 400 drawing area.

const N = (label, x, y) => ({ label, x, y });
const graph = (nodes, pairs) => ({ nodes, edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });

/** Two offices joined through one router (D), and a printer hanging off G by one cable. */
function offices() {
  const nodes = [N('A', 60, 90), N('B', 60, 310), N('C', 190, 200), N('D', 300, 200), N('E', 410, 90), N('F', 410, 310), N('G', 500, 200), N('H', 570, 330)];
  return graph(nodes, [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3], [3, 4], [3, 5], [4, 6], [5, 6], [4, 5], [6, 7]]);
}

/** A ring of eight: every vertex and edge has a way round. */
function ring() {
  const nodes = [];
  for (let i = 0; i < 8; i++) nodes.push(N(String.fromCharCode(65 + i), 300 + 160 * Math.cos((2 * Math.PI * i) / 8 - Math.PI / 2), 200 + 160 * Math.sin((2 * Math.PI * i) / 8 - Math.PI / 2)));
  return graph(nodes, Array.from({ length: 8 }, (_, i) => [i, (i + 1) % 8]));
}

/** Two triangles that share one vertex: two edges must go, but one vertex is enough. */
function bowtie() {
  const nodes = [N('A', 100, 90), N('B', 100, 310), N('C', 300, 200), N('D', 500, 90), N('E', 500, 310)];
  return graph(nodes, [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]]);
}

/** The cube: every vertex has three neighbours, and it takes three removals to cut it. */
function cube() {
  const nodes = [N('A', 120, 80), N('B', 400, 80), N('C', 400, 330), N('D', 120, 330), N('E', 210, 150), N('F', 490, 150), N('G', 490, 380), N('H', 210, 380)];
  return graph(nodes, [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]);
}

/** A ladder of 2 x 10 rungs with a tail: big enough that one search per removal adds up. */
function ladder() {
  const nodes = [];
  const cols = 10;
  for (let c = 0; c < cols; c++) nodes.push(N(String.fromCharCode(65 + c), 40 + c * 58, 120));
  for (let c = 0; c < cols; c++) nodes.push(N(String.fromCharCode(65 + cols + c), 40 + c * 58, 260));
  nodes.push(N('U', 562, 360), N('V', 470, 360));
  const pairs = [];
  for (let c = 0; c < cols; c++) {
    pairs.push([c, cols + c]);
    if (c + 1 < cols) pairs.push([c, c + 1], [cols + c, cols + c + 1]);
  }
  pairs.push([2 * cols - 1, 2 * cols], [2 * cols, 2 * cols + 1]);
  return graph(nodes, pairs);
}

export const presets = [
  { id: 'offices', name: 'Two offices, one router, one printer', input: offices },
  { id: 'ring', name: 'Ring of eight', input: ring },
  { id: 'bowtie', name: 'Two triangles sharing a vertex', input: bowtie },
  { id: 'cube', name: 'Cube (three neighbours each)', input: cube },
  { id: 'ladder', name: 'Ladder with a tail (22 vertices)', input: ladder },
];
