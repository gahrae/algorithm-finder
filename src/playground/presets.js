// Preset inputs. Each claim on a page that says "works well on" or "falls
// short on" links to one of these, so readers can check it themselves.
// Coordinates live in a 600 x 400 drawing area.
import { mulberry32 } from '../lib/rng.js';

const W = 600;
const H = 400;
const M = 30; // margin

function randomPoints(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(M + r() * (W - 2 * M)), y: Math.round(M + r() * (H - 2 * M)) }));
}

function clusters(seed) {
  const r = mulberry32(seed);
  const centres = [
    { x: 110, y: 100 },
    { x: 480, y: 90 },
    { x: 300, y: 320 },
    { x: 520, y: 330 },
  ];
  const pts = [];
  for (const c of centres) {
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * 45;
      pts.push({ x: Math.round(c.x + Math.cos(a) * d), y: Math.round(c.y + Math.sin(a) * d) });
    }
  }
  return pts;
}

/**
 * Points on a horizontal line at 0, +1, -2, +4, -8, ... (scaled), with the
 * start in the middle. Each nearest unvisited point is on the opposite side,
 * so nearest neighbour sweeps back and forth across the line.
 */
function zigzag() {
  const offsets = [0, 1, -2, 4, -8, 16, -32];
  return offsets.map((o, i) => ({ x: 380 + o * 8, y: 190 + i * 3 }));
}

export const tspPresets = [
  { id: 'random-20', name: '20 random points', points: () => randomPoints(20, 7) },
  { id: 'small-8', name: '8 random points', points: () => randomPoints(8, 3) },
  { id: 'small-10', name: '10 random points', points: () => randomPoints(10, 11) },
  { id: 'clusters', name: 'Four clusters', points: () => clusters(5) },
  { id: 'zigzag', name: 'Zig-zag on a line', points: zigzag },
  {
    id: 'circle',
    name: 'Circle (optimum is obvious)',
    points: () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i * 7 * Math.PI * 2) / 16; // shuffled order around the circle
        return { x: Math.round(300 + Math.cos(a) * 160), y: Math.round(200 + Math.sin(a) * 160) };
      }),
  },
  {
    id: 'grid',
    name: '5 × 4 grid',
    points: () => Array.from({ length: 20 }, (_, i) => ({ x: 120 + (i % 5) * 90, y: 70 + Math.floor(i / 5) * 90 })),
  },
  { id: 'random-200', name: '200 random points', points: () => randomPoints(200, 42) },
];

// ---- Graphs ---------------------------------------------------------------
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

export const graphPresets = [
  { id: 'city', name: 'Small road map', graph: city },
  { id: 'grid', name: 'Grid with a wall', graph: grid },
  { id: 'unweighted', name: 'Unweighted (all edges 1)', graph: unweighted },
  { id: 'negative-edge', name: 'Negative edge (a rebate)', graph: negativeEdge },
  { id: 'negative-cycle', name: 'Negative cycle', graph: negativeCycle },
  { id: 'dag', name: 'DAG with negative edges', graph: dag },
  { id: 'shortcut', name: 'Edge shorter than it looks', graph: shortcut },
];

export const presetsFor = { tsp: tspPresets, 'shortest-path': graphPresets };
