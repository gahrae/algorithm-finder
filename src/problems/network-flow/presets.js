// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the network flow page. Edge weights are capacities.
// Each "works well" / "falls short" claim links to one of these.
// Coordinates live in a 600 x 400 drawing area.

const N = (label, x, y) => ({ label, x, y });
const E = (u, v, w) => ({ u, v, w });

/** A small pipe network: the usual first example. */
function pipes() {
  const nodes = [N('S', 50, 200), N('A', 200, 90), N('B', 200, 310), N('C', 380, 90), N('D', 380, 310), N('T', 550, 200)];
  const edges = [E(0, 1, 10), E(0, 2, 10), E(1, 2, 2), E(1, 3, 4), E(1, 4, 8), E(2, 4, 9), E(4, 3, 6), E(3, 5, 10), E(4, 5, 10)];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 5 };
}

/**
 * Four vertices, four big pipes and one thin cross pipe (Edmonds and Karp's
 * bad example). The edges are listed so that a depth-first search keeps
 * trying the thin pipe first.
 */
function thinPipe() {
  const X = 100;
  const nodes = [N('S', 60, 200), N('U', 300, 320), N('V', 300, 80), N('T', 540, 200)];
  const edges = [E(0, 1, X), E(1, 2, 1), E(0, 2, X), E(2, 3, X), E(1, 3, X)];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 3 };
}

/**
 * Six vertices with mixed capacities, including two thin pipes. Found by
 * searching small random networks for one where depth-first paths do badly.
 */
function mixed() {
  const nodes = [N('S', 50, 200), N('A', 400, 320), N('B', 200, 320), N('C', 200, 80), N('D', 400, 80), N('T', 550, 200)];
  const edges = [E(4, 3, 23), E(0, 5, 1), E(2, 1, 80), E(3, 2, 30), E(3, 1, 1), E(0, 3, 77), E(4, 2, 61), E(3, 5, 93), E(1, 4, 96), E(4, 5, 93), E(0, 2, 99), E(2, 5, 90)];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 5 };
}

/** Matching 5 workers to 5 jobs, as a flow with every capacity 1. */
function matching() {
  const nodes = [N('S', 40, 200)];
  const left = ['A', 'B', 'C', 'D', 'E'];
  const right = ['F', 'G', 'H', 'I', 'J'];
  left.forEach((l, i) => nodes.push(N(l, 200, 50 + i * 75)));
  right.forEach((r, i) => nodes.push(N(r, 400, 50 + i * 75)));
  nodes.push(N('T', 560, 200));
  const t = nodes.length - 1;
  const edges = [];
  for (let i = 1; i <= 5; i++) edges.push(E(0, i, 1));
  const likes = [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 4], [3, 2], [3, 3], [4, 0], [4, 4]];
  for (const [a, b] of likes) edges.push(E(1 + a, 6 + b, 1));
  for (let j = 6; j <= 10; j++) edges.push(E(j, t, 1));
  return { nodes, edges, directed: true, scale: 0, s: 0, t };
}

/** A grid of roads with different capacities, where long detours tempt a depth-first search. */
function grid() {
  const cols = 5;
  const rows = 3;
  const nodes = [N('S', 40, 200)];
  const id = (r, c) => 1 + r * cols + c;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push(N(letters[r * cols + c], 130 + c * 90, 80 + r * 120));
  nodes.push(N('T', 560, 200));
  const t = nodes.length - 1;
  const caps = [7, 3, 5, 4, 6, 2, 8, 3, 5, 4, 6, 7, 2, 5, 3, 4, 6, 2, 7, 5, 3, 4, 8, 6, 5, 3, 7, 4, 2, 6];
  let k = 0;
  const edges = [];
  for (let r = 0; r < rows; r++) edges.push(E(0, id(r, 0), 10));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (r + 1 < rows) edges.push(E(id(r, c), id(r + 1, c), caps[k++ % caps.length]));
      if (c + 1 < cols) edges.push(E(id(r, c), id(r, c + 1), caps[k++ % caps.length]));
    }
  for (let r = 0; r < rows; r++) edges.push(E(id(r, cols - 1), t, 10));
  return { nodes, edges, directed: false, scale: 0, s: 0, t };
}

export const presets = [
  { id: 'pipes', name: 'Small pipe network', input: pipes },
  { id: 'thin-pipe', name: 'Big pipes and one thin cross pipe', input: thinPipe },
  { id: 'mixed', name: 'Mixed capacities (bad for depth-first)', input: mixed },
  { id: 'matching', name: 'Workers and jobs (all capacities 1)', input: matching },
  { id: 'grid', name: 'Road grid, two-way roads', input: grid },
];
