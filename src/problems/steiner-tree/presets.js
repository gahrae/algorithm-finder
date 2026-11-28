// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the Steiner tree page. Terminals (the vertices that must
// be connected) have terminal: true and are drawn with a green ring.
// Coordinates live in a 600 x 400 area; weights are the drawn length / 10,
// rounded up, unless set by hand.
import { mulberry32 } from '../../lib/rng.js';

const L = (i) => String.fromCharCode(65 + i);
const SCALE = 0.1;
const len = (a, b) => Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * SCALE);

/** nodes: [x, y, isTerminal]; pairs: [u, v] or [u, v, weight]. */
function graph(nodes, pairs) {
  return {
    nodes: nodes.map(([x, y, t], i) => ({ x: Math.round(x), y: Math.round(y), label: L(i), ...(t ? { terminal: true } : {}) })),
    edges: pairs.map(([u, v, w]) => ({ u, v, w: w ?? len(nodes[u], nodes[v]) })),
    directed: false,
    scale: SCALE,
  };
}

/**
 * Five terminals on a pentagon, joined around the edge by links of weight 5,
 * and a hub in the middle with spokes of weight 3. Going through the hub
 * costs 6 between neighbours, more than the direct 5, so the shortest-path
 * methods never use it; but the star through the hub costs only 15.
 */
function hub() {
  const pts = Array.from({ length: 5 }, (_, i) => [300 + 160 * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / 5), 210 + 160 * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / 5), true]);
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5, 5], [i, 5, 3]);
  return graph([...pts, [300, 210, false]], pairs);
}

/** A small road map with two marked places: the answer is just the shortest path. */
function twoTerminals() {
  const g = roads();
  g.nodes.forEach((n, i) => (n.terminal = i === 0 || i === 8 ? true : undefined));
  g.nodes.forEach((n) => n.terminal === undefined && delete n.terminal);
  return g;
}

/** Every vertex is a terminal: the answer is a minimum spanning tree. */
function allTerminals() {
  const g = roads();
  g.nodes.forEach((n) => (n.terminal = true));
  return g;
}

function roads() {
  const nodes = [[60, 200], [170, 90], [180, 300], [300, 190], [330, 60], [330, 340], [440, 130], [450, 270], [550, 200]].map(([x, y]) => [x, y, false]);
  const pairs = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [3, 7], [4, 6], [5, 7], [6, 8], [7, 8]];
  return graph(nodes, pairs);
}

/** A seeded random network: nearby sites can be linked, some sites must be connected. */
function network(n, seed, reach, terminals) {
  const r = mulberry32(seed);
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 10000) {
    const p = [35 + r() * 530, 35 + r() * 330];
    if (pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 60)) pts.push(p);
  }
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < reach) pairs.push([i, j]);
  const marked = new Set();
  while (marked.size < terminals) marked.add(Math.floor(r() * pts.length));
  return graph(pts.map(([x, y], i) => [x, y, marked.has(i)]), pairs);
}

export const presets = [
  { id: 'hub', name: 'Five sites and a hub', input: hub },
  { id: 'two-terminals', name: 'Two terminals: a shortest path', input: twoTerminals },
  { id: 'all-terminals', name: 'All terminals: a spanning tree', input: allTerminals },
  { id: 'network-15', name: 'Network, 15 sites, 5 terminals', input: () => network(15, 45, 170, 5) },
  { id: 'network-30', name: 'Network, 30 sites, 6 terminals', input: () => network(30, 7, 130, 6) },
];
