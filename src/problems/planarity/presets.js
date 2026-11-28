// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example graphs for the planarity page. Several planar ones are drawn with
// crossings on purpose: planarity is about whether some drawing avoids them.
// Each "works well" / "falls short" claim links to one of these.

const letter = (i) => String.fromCharCode(65 + i);
const graph = (nodes, pairs) => ({ nodes: nodes.map(([x, y], i) => ({ x, y, label: letter(i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });
const ring = (n, cx, cy, r, turn = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [Math.round(cx + r * Math.cos(turn + (2 * Math.PI * i) / n)), Math.round(cy + r * Math.sin(turn + (2 * Math.PI * i) / n))]);

/** K5: five vertices, every pair joined. */
function k5() {
  const pairs = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) pairs.push([i, j]);
  return graph(ring(5, 300, 205, 170), pairs);
}

/** K3,3: three houses (A, B, C), each joined to three utilities (D, E, F). */
function k33() {
  const pos = [[150, 80], [300, 80], [450, 80], [150, 320], [300, 320], [450, 320]];
  const pairs = [];
  for (let i = 0; i < 3; i++) for (let j = 3; j < 6; j++) pairs.push([i, j]);
  return graph(pos, pairs);
}

/** The Petersen graph: few edges for its size, yet not planar. */
function petersen() {
  const outer = ring(5, 300, 205, 175);
  const inner = ring(5, 300, 205, 80);
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5], [i, i + 5], [5 + i, 5 + ((i + 2) % 5)]);
  return graph([...outer, ...inner], pairs);
}

/** The octahedron (6 vertices, 12 edges = 3v − 6), drawn with crossings. */
function octahedron() {
  const pos = [[90, 200], [510, 200], [300, 50], [300, 350], [230, 140], [370, 260]];
  // opposite pairs (0,1), (2,3), (4,5) are the only non-edges
  const pairs = [];
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (!((i === 0 && j === 1) || (i === 2 && j === 3) || (i === 4 && j === 5))) pairs.push([i, j]);
  return graph(pos, pairs);
}

/** A 4 x 4 street grid with two diagonals: planar, but with many rotation systems. */
function grid() {
  const pos = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) pos.push([120 + c * 120, 50 + r * 100]);
  const pairs = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const v = r * 4 + c;
      if (c < 3) pairs.push([v, v + 1]);
      if (r < 3) pairs.push([v, v + 4]);
    }
  pairs.push([0, 5], [10, 15]);
  return graph(pos, pairs);
}

/** Two K4s sharing vertex D, with a tail: three blocks. */
function blocks() {
  const pos = [[80, 100], [80, 300], [200, 200], [320, 200], [440, 100], [440, 300], [560, 200], [320, 360]];
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [3, 4], [3, 5], [3, 6], [4, 5], [4, 6], [5, 6], [3, 7]];
  return graph(pos, pairs);
}

/** K3,3 with its edges split by extra vertices: still not planar, and only 2 + 2 + ... rotations. */
function subdivided() {
  const pos = [[100, 70], [300, 70], [500, 70], [100, 330], [300, 330], [500, 330], [200, 200], [400, 200], [300, 200]];
  const pairs = [[0, 3], [0, 6], [6, 4], [0, 5], [1, 3], [1, 4], [1, 8], [8, 5], [2, 3], [2, 7], [7, 4], [2, 5]];
  return graph(pos, pairs);
}

export const presets = [
  { id: 'k5', name: 'K5 (five vertices, all joined)', input: k5 },
  { id: 'k33', name: 'Three houses, three utilities (K3,3)', input: k33 },
  { id: 'petersen', name: 'Petersen graph', input: petersen },
  { id: 'octahedron', name: 'Octahedron, drawn with crossings', input: octahedron },
  { id: 'grid', name: 'Street grid with two diagonals', input: grid },
  { id: 'blocks', name: 'Two K4s sharing a vertex', input: blocks },
  { id: 'subdivided', name: 'K3,3 with extra vertices on edges', input: subdivided },
];
