// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the minimum spanning tree page. Each "works well" /
// "falls short" claim links to one of these. Coordinates live in a 600 x 400
// drawing area. Edges are undirected.

const L = (i) => String.fromCharCode(65 + i);
const nodes = (pts) => pts.map(([x, y], i) => ({ x, y, label: L(i) }));
const edges = (list) => list.map(([u, v, w]) => ({ u, v, w }));

/** A small cable network with all weights different, so the answer is unique. */
function town() {
  return {
    nodes: nodes([[60, 200], [170, 80], [170, 320], [300, 200], [320, 60], [320, 340], [450, 120], [450, 290], [550, 200]]),
    edges: edges([
      [0, 1, 7], [0, 2, 5], [1, 2, 9], [1, 3, 8], [2, 3, 6], [1, 4, 12], [3, 4, 4], [2, 5, 11],
      [3, 5, 10], [4, 6, 3], [3, 6, 13], [3, 7, 14], [5, 7, 2], [6, 7, 15], [6, 8, 1], [7, 8, 16],
    ]),
    directed: false,
    scale: 0,
  };
}

/** Ten sites where any two can be joined: 45 edges, weight = distance in pixels / 10, rounded. */
function complete() {
  const pts = [[80, 80], [150, 100], [100, 160], [300, 200], [250, 330], [400, 90], [560, 110], [470, 270], [540, 300], [490, 350]];
  const list = [];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) list.push([i, j, Math.round(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) / 10)]);
  return { nodes: nodes(pts), edges: edges(list), directed: false, scale: 0.1 };
}

/** A path whose weights make the trees merge only in pairs: Borůvka's worst case. */
function chain() {
  const pts = Array.from({ length: 8 }, (_, i) => [50 + i * 72, i % 2 ? 150 : 250]);
  return { nodes: nodes(pts), edges: edges([[0, 1, 1], [1, 2, 5], [2, 3, 2], [3, 4, 7], [4, 5, 3], [5, 6, 6], [6, 7, 4]]), directed: false, scale: 0 };
}

/** A 3 x 3 grid where every edge weighs 1: every spanning tree is a minimum one. */
function ties() {
  const pts = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pts.push([150 + c * 150, 70 + r * 130]);
  const list = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      if (c < 2) list.push([r * 3 + c, r * 3 + c + 1, 1]);
      if (r < 2) list.push([r * 3 + c, (r + 1) * 3 + c, 1]);
    }
  return { nodes: nodes(pts), edges: edges(list), directed: false, scale: 0 };
}

/** Two groups of sites with no edge between them. */
function islands() {
  return {
    nodes: nodes([[60, 120], [180, 60], [200, 200], [90, 300], [230, 340], [380, 90], [520, 70], [430, 220], [560, 260], [400, 350]]),
    edges: edges([
      [0, 1, 4], [0, 2, 6], [1, 2, 3], [0, 3, 7], [2, 3, 5], [3, 4, 2], [2, 4, 8],
      [5, 6, 3], [5, 7, 4], [6, 7, 6], [6, 8, 9], [7, 8, 2], [7, 9, 5], [8, 9, 7],
    ]),
    directed: false,
    scale: 0,
  };
}

/** Some edges pay you (negative weight), as with a subsidised link. */
function negative() {
  const g = town();
  g.edges[11].w = -6; // D–H
  g.edges[1].w = -2; // A–C
  return g;
}

export const presets = [
  { id: 'town', name: 'Cable network (9 sites)', input: town },
  { id: 'complete', name: 'Every pair joinable (10 sites)', input: complete },
  { id: 'chain', name: 'Chain that merges in pairs', input: chain },
  { id: 'ties', name: 'Grid, all weights equal', input: ties },
  { id: 'islands', name: 'Two separate groups', input: islands },
  { id: 'negative', name: 'Some negative weights', input: negative },
];
