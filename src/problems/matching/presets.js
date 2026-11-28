// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the matching page. Each claim links to one.
// Coordinates live in a 600 x 400 drawing area. Graphs are undirected and
// unweighted. Edge order matters for the greedy method, which takes edges
// in the order listed.

const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const nodes = (pts) => pts.map(([x, y], i) => ({ x, y, label: L[i] }));
const graph = (pts, pairs) => ({ nodes: nodes(pts), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0.1 });

/** Workers A–E on the left, jobs F–J on the right. */
function jobs() {
  const pts = [];
  for (let i = 0; i < 5; i++) pts.push([130, 50 + i * 75]);
  for (let i = 0; i < 5; i++) pts.push([470, 50 + i * 75]);
  const [A, B, C, D, E, F, G, H, I, J] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return graph(pts, [[A, G], [B, H], [C, I], [A, F], [B, G], [C, H], [D, I], [E, J]]);
}

/** A path of three edges, with the middle edge listed first. */
function path3() {
  return graph([[90, 200], [230, 200], [370, 200], [510, 200]], [[1, 2], [0, 1], [2, 3]]);
}

/** Two triangles joined by an edge, plus stems: not bipartite. */
function oddCycle() {
  // A–B–C triangle, D–E–F triangle, C–D bridge, stems A–G and F–H.
  return graph(
    [[160, 110], [160, 290], [270, 200], [380, 200], [490, 110], [490, 290], [50, 60], [580, 340]],
    [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 3], [0, 6], [5, 7]],
  );
}

/** A 4 x 4 grid: bipartite, with a perfect matching of 8 pairs. */
function grid() {
  const pts = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) pts.push([120 + c * 120, 50 + r * 100]);
  const pairs = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      if (c + 1 < 4) pairs.push([r * 4 + c, r * 4 + c + 1]);
      if (r + 1 < 4) pairs.push([r * 4 + c, (r + 1) * 4 + c]);
    }
  return graph(pts, pairs);
}

export const presets = [
  { id: 'jobs', name: 'Workers and jobs (bipartite)', input: jobs },
  { id: 'path3', name: 'Path of three edges', input: path3 },
  { id: 'odd-cycle', name: 'Triangles (not bipartite)', input: oddCycle },
  { id: 'grid', name: '4 x 4 grid', input: grid },
];
