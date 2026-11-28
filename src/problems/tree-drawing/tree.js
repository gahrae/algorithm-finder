// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the tree drawing page: read a graph as a tree rooted at
// vertex 0, measure drawings, and scale them into the 600 x 400 area.
import { crossings } from '../graph-drawing/geometry.js';

const W = 600;
const H = 400;
const MARGIN = 40;

/**
 * Rooted tree from an undirected graph: { children, parent, depth, order (preorder) }.
 * Children keep the order of their vertex numbers. Returns { error } if the
 * graph is not a tree.
 */
export function rootedTree(graph) {
  const n = graph.nodes.length;
  if (n === 0) return { children: [], parent: [], depth: [], order: [] };
  const simple = graph.edges.filter((e) => e.u !== e.v);
  if (simple.length !== graph.edges.length) return { error: 'Not a tree: it has a loop.' };
  if (simple.length !== n - 1) return { error: `Not a tree: a tree on ${n} vertices has ${n - 1} edges, this graph has ${simple.length}.` };
  const adj = Array.from({ length: n }, () => []);
  for (const e of simple) {
    adj[e.u].push(e.v);
    adj[e.v].push(e.u);
  }
  const parent = new Array(n).fill(-2);
  const depth = new Array(n).fill(0);
  const children = Array.from({ length: n }, () => []);
  const order = [];
  parent[0] = -1;
  const stack = [0];
  while (stack.length) {
    const v = stack.pop();
    order.push(v);
    const kids = adj[v].filter((w) => w !== parent[v]).sort((a, b) => a - b);
    for (const w of kids) {
      if (parent[w] !== -2) return { error: 'Not a tree: it has a cycle.' };
      parent[w] = v;
      depth[w] = depth[v] + 1;
      children[v].push(w);
    }
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
  if (order.length !== n) return { error: 'Not a tree: it is not connected.' };
  return { children, parent, depth, order };
}

/** Grid positions (x in columns, y in levels) to pixels, the same scale both ways where it fits. */
export function toPixels(xs, ys) {
  if (!xs.length) return [];
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const y1 = Math.max(...ys);
  const sx = x1 > x0 ? (W - 2 * MARGIN) / (x1 - x0) : 0;
  const sy = y1 > 0 ? Math.min((H - 2 * MARGIN) / y1, 90) : 0;
  return xs.map((x, i) => ({
    x: Math.round((x1 > x0 ? MARGIN + (x - x0) * sx : W / 2) * 10) / 10,
    y: Math.round((MARGIN + ys[i] * sy) * 10) / 10,
  }));
}

/** Smallest distance between two vertices of the drawing, in pixels. */
export function closest(pos) {
  let best = Infinity;
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) best = Math.min(best, Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y));
  return best === Infinity ? null : Math.round(best);
}

/** Parents not centred over their children (first and last child), on the grid. */
export function offCentre(tree, xs) {
  let c = 0;
  tree.children.forEach((kids, v) => {
    if (kids.length && Math.abs(xs[v] - (xs[kids[0]] + xs[kids[kids.length - 1]]) / 2) > 1e-9) c++;
  });
  return c;
}

export function measure(graph, pos, extra = {}) {
  return { ...extra, Crossings: crossings(graph, pos), 'Closest pair (px)': closest(pos) };
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}
