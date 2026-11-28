// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the shortest-path page. Each claim that says "works
// well" or "falls short" links to one of these.
// Coordinates live in a 600 x 400 drawing area.

// Weight scale: 1 unit of weight per 10 px of drawn length. A* uses the same
// scale for its straight-line estimate.
const SCALE = 0.1;

function len(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) * SCALE;
}

/** Undirected edges whose weight is the drawn length rounded up, plus `extra`. */
function geometricEdges(nodes, pairs, extra = {}) {
  return pairs.map(([u, v]) => ({ u, v, w: Math.ceil(len(nodes[u], nodes[v])) + (extra[`${u}-${v}`] ?? 0) }));
}

function city() {
  const nodes = [
    { x: 60, y: 200, label: 'A' },
    { x: 170, y: 90, label: 'B' },
    { x: 180, y: 300, label: 'C' },
    { x: 300, y: 190, label: 'D' },
    { x: 330, y: 60, label: 'E' },
    { x: 330, y: 340, label: 'F' },
    { x: 440, y: 130, label: 'G' },
    { x: 450, y: 270, label: 'H' },
    { x: 550, y: 200, label: 'I' },
  ];
  const pairs = [
    [0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [3, 7], [4, 6], [5, 7], [6, 8], [7, 8], [0, 3],
  ];
  // Make the direct A–D road slow (traffic), and the B–E–G route a bit slow.
  const edges = geometricEdges(nodes, pairs, { '0-3': 14, '4-6': 3 });
  return { nodes, edges, directed: false, scale: SCALE, s: 0, t: 8 };
}

function grid() {
  const cols = 9;
  const rows = 6;
  const nodes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push({ x: 40 + c * 65, y: 40 + r * 64, label: String(r * cols + c) });
  const id = (r, c) => r * cols + c;
  // A wall down column 4 with a gap at the bottom.
  const wall = new Set([id(0, 4), id(1, 4), id(2, 4), id(3, 4)]);
  const pairs = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (wall.has(id(r, c))) continue;
      if (c + 1 < cols && !wall.has(id(r, c + 1))) pairs.push([id(r, c), id(r, c + 1)]);
      if (r + 1 < rows && !wall.has(id(r + 1, c))) pairs.push([id(r, c), id(r + 1, c)]);
    }
  return { nodes, edges: geometricEdges(nodes, pairs), directed: false, scale: SCALE, s: id(2, 0), t: id(2, 8) };
}

function unweighted() {
  const g = city();
  return { ...g, edges: g.edges.map((e) => ({ ...e, w: 1 })), scale: 0 };
}

/**
 * A detour via J looks long on screen, but the J–I edge costs only 3. The
 * straight-line estimate at J is far too high, so A* finishes on the normal
 * route before it tries J.
 */
function shortcut() {
  const g = city();
  g.nodes.push({ x: 90, y: 370, label: 'J' });
  const j = g.nodes.length - 1;
  g.edges.push({ u: 0, v: j, w: Math.ceil(len(g.nodes[0], g.nodes[j])) });
  g.edges.push({ u: j, v: 8, w: 3 });
  return g;
}

function negativeEdge() {
  const nodes = [
    { x: 80, y: 200, label: 'S' },
    { x: 260, y: 90, label: 'A' },
    { x: 260, y: 310, label: 'B' },
    { x: 440, y: 90, label: 'C' },
    { x: 540, y: 200, label: 'T' },
  ];
  const edges = [
    { u: 0, v: 1, w: 2 },
    { u: 0, v: 2, w: 5 },
    { u: 2, v: 1, w: -4 }, // the rebate
    { u: 1, v: 3, w: 3 },
    { u: 3, v: 4, w: 2 },
  ];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 4 };
}

function negativeCycle() {
  const nodes = [
    { x: 80, y: 200, label: 'S' },
    { x: 240, y: 110, label: 'A' },
    { x: 400, y: 110, label: 'B' },
    { x: 320, y: 290, label: 'C' },
    { x: 540, y: 200, label: 'T' },
  ];
  const edges = [
    { u: 0, v: 1, w: 4 },
    { u: 1, v: 2, w: 1 },
    { u: 2, v: 3, w: -3 },
    { u: 3, v: 1, w: 1 }, // A → B → C → A costs 1 − 3 + 1 = −1
    { u: 2, v: 4, w: 2 },
  ];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 4 };
}

function dag() {
  const nodes = [
    { x: 60, y: 200, label: 'S' },
    { x: 180, y: 90, label: 'A' },
    { x: 180, y: 310, label: 'B' },
    { x: 320, y: 90, label: 'C' },
    { x: 320, y: 310, label: 'D' },
    { x: 450, y: 200, label: 'E' },
    { x: 560, y: 200, label: 'T' },
  ];
  const edges = [
    { u: 0, v: 1, w: 3 },
    { u: 0, v: 2, w: 6 },
    { u: 1, v: 3, w: 4 },
    { u: 2, v: 1, w: -2 },
    { u: 2, v: 4, w: 2 },
    { u: 3, v: 5, w: 1 },
    { u: 4, v: 3, w: -3 },
    { u: 4, v: 5, w: 5 },
    { u: 5, v: 6, w: 2 },
    { u: 3, v: 6, w: 6 },
  ];
  return { nodes, edges, directed: true, scale: 0, s: 0, t: 6 };
}

export const presets = [
  { id: 'city', name: 'Small road map', input: city },
  { id: 'grid', name: 'Grid with a wall', input: grid },
  { id: 'unweighted', name: 'Unweighted (all edges 1)', input: unweighted },
  { id: 'negative-edge', name: 'Negative edge (a rebate)', input: negativeEdge },
  { id: 'negative-cycle', name: 'Negative cycle', input: negativeCycle },
  { id: 'dag', name: 'DAG with negative edges', input: dag },
  { id: 'shortcut', name: 'Edge shorter than it looks', input: shortcut },
];
