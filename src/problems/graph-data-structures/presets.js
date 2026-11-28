// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example graphs for the graph data structures page, drawn in a 600 x 400
// area. Each "works well" / "falls short" claim links to one of these.

const label = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));
const edge = (u, v) => ({ u, v, w: 1 });

function grid(rows, cols) {
  const nodes = [];
  const edges = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push({ x: 70 + c * (460 / (cols - 1)), y: 50 + r * (300 / (rows - 1)), label: label(r * cols + c) });
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) edges.push(edge(i, i + 1));
      if (r + 1 < rows) edges.push(edge(i, i + cols));
    }
  return { nodes, edges };
}

function circle(n, cx = 300, cy = 200, r = 160, offset = 0) {
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(cx + r * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n)), y: Math.round(cy + r * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)), label: label(i + offset) }));
}

export const presets = [
  {
    id: 'small',
    name: 'A small road map (6 places)',
    input: () => ({
      nodes: [
        { x: 80, y: 200, label: 'A' },
        { x: 200, y: 90, label: 'B' },
        { x: 210, y: 310, label: 'C' },
        { x: 360, y: 180, label: 'D' },
        { x: 470, y: 80, label: 'E' },
        { x: 500, y: 300, label: 'F' },
      ],
      edges: [edge(0, 1), edge(0, 2), edge(1, 3), edge(2, 3), edge(3, 4), edge(3, 5)],
      directed: false,
      scale: 0.1,
      s: 0,
      t: 2,
    }),
  },
  {
    id: 'grid',
    name: 'Sparse: a 5 × 6 grid (30 vertices, 49 edges)',
    input: () => ({ ...grid(5, 6), directed: false, scale: 0.1, s: 0, t: 29 }),
  },
  {
    id: 'complete',
    name: 'Dense: every pair joined (8 vertices, 28 edges)',
    input: () => {
      const edges = [];
      for (let u = 0; u < 8; u++) for (let v = u + 1; v < 8; v++) edges.push(edge(u, v));
      return { nodes: circle(8), edges, directed: false, scale: 0.1, s: 0, t: 5 };
    },
  },
  {
    id: 'follows',
    name: 'Directed: one account follows 14 others',
    input: () => {
      const nodes = [{ x: 300, y: 200, label: 'A' }, ...circle(14, 300, 200, 165, 1)];
      const edges = Array.from({ length: 14 }, (_, i) => edge(0, i + 1));
      edges.push(edge(3, 9), edge(9, 12));
      return { nodes, edges, directed: true, scale: 0.1, s: 0, t: 14 };
    },
  },
  {
    id: 'two-parts',
    name: 'Two separate groups (s reaches only its own)',
    input: () => {
      const left = circle(6, 160, 200, 110);
      const right = circle(6, 440, 200, 110, 6);
      const edges = [];
      for (let i = 0; i < 6; i++) edges.push(edge(i, (i + 1) % 6), edge(6 + i, 6 + ((i + 1) % 6)));
      return { nodes: [...left, ...right], edges, directed: false, scale: 0.1, s: 0, t: 6 };
    },
  },
];
