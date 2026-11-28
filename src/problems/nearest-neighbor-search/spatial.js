// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Spatial indexes shared by the nearest neighbour and range search pages:
// a uniform grid of buckets and a 2-d tree. Both count their setup work so
// the pages can show what an index costs to build.
import { mergeSort } from '../convex-hull/geom.js';

/**
 * Uniform grid over the bounding box of the given points, sized so each cell
 * holds about `perCell` points on average. setup counts bucket inserts.
 */
export function buildGrid(points, ids, perCell = 2) {
  const m = ids.length;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const i of ids) {
    x0 = Math.min(x0, points[i].x);
    y0 = Math.min(y0, points[i].y);
    x1 = Math.max(x1, points[i].x);
    y1 = Math.max(y1, points[i].y);
  }
  if (!m) [x0, y0, x1, y1] = [0, 0, 1, 1];
  const k = Math.max(1, Math.ceil(Math.sqrt(m / perCell)));
  const cw = Math.max(x1 - x0, 1) / k;
  const ch = Math.max(y1 - y0, 1) / k;
  const cells = Array.from({ length: k * k }, () => []);
  const col = (x) => Math.min(k - 1, Math.max(0, Math.floor((x - x0) / cw)));
  const row = (y) => Math.min(k - 1, Math.max(0, Math.floor((y - y0) / ch)));
  for (const i of ids) cells[row(points[i].y) * k + col(points[i].x)].push(i);
  const rect = (c, r) => ({ x: x0 + c * cw, y: y0 + r * ch, w: cw, h: ch });
  /** Grid lines as drawing shapes. */
  const lines = () => {
    const out = [];
    for (let c = 0; c <= k; c++) out.push({ type: 'line', cls: 'split', x1: x0 + c * cw, y1: y0, x2: x0 + c * cw, y2: y0 + k * ch });
    for (let r = 0; r <= k; r++) out.push({ type: 'line', cls: 'split', x1: x0, y1: y0 + r * ch, x2: x0 + k * cw, y2: y0 + r * ch });
    return out;
  };
  return { k, cw, ch, x0, y0, cells, col, row, rect, lines, setup: m };
}

/** Squared distance from point q to rectangle {x, y, w, h} (0 if inside). */
export function rectDist2(q, r) {
  const dx = Math.max(r.x - q.x, 0, q.x - (r.x + r.w));
  const dy = Math.max(r.y - q.y, 0, q.y - (r.y + r.h));
  return dx * dx + dy * dy;
}

/**
 * Balanced 2-d tree: split at the median, alternating x and y. Each node
 * keeps the box it covers, for drawing and pruning. setup counts the
 * comparisons used to sort at each level.
 */
export function buildKd(points, ids, box = { x: 0, y: 0, w: 600, h: 400 }) {
  let setup = 0;
  const build = (list, depth, b) => {
    if (!list.length) return null;
    const axis = depth % 2 === 0 ? 'x' : 'y';
    const other = axis === 'x' ? 'y' : 'x';
    const sorted = mergeSort(list, (i, j) => {
      setup++;
      return points[i][axis] - points[j][axis] || points[i][other] - points[j][other] || i - j;
    });
    const mid = sorted.length >> 1;
    const i = sorted[mid];
    const v = points[i][axis];
    const lo = axis === 'x' ? { ...b, w: v - b.x } : { ...b, h: v - b.y };
    const hi = axis === 'x' ? { ...b, x: v, w: b.x + b.w - v } : { ...b, y: v, h: b.y + b.h - v };
    return { i, axis, box: b, left: build(sorted.slice(0, mid), depth + 1, lo), right: build(sorted.slice(mid + 1), depth + 1, hi) };
  };
  const root = build(ids, 0, box);
  return { root, setup };
}

/** The split line of a node, clipped to its box, as a drawing shape. */
export function splitShape(points, node, cls = 'split') {
  const p = points[node.i];
  const b = node.box;
  return node.axis === 'x' ? { type: 'line', cls, x1: p.x, y1: b.y, x2: p.x, y2: b.y + b.h } : { type: 'line', cls, x1: b.x, y1: p.y, x2: b.x + b.w, y2: p.y };
}

/** All split lines of a tree. */
export function allSplits(points, node, out = []) {
  if (!node) return out;
  out.push(splitShape(points, node));
  allSplits(points, node.left, out);
  allSplits(points, node.right, out);
  return out;
}

/** The drawing box for a tree: the 600 x 400 view, grown to cover any point outside it. */
export function viewBox(points, ids) {
  let x0 = 0;
  let y0 = 0;
  let x1 = 600;
  let y1 = 400;
  for (const i of ids) {
    x0 = Math.min(x0, points[i].x);
    y0 = Math.min(y0, points[i].y);
    x1 = Math.max(x1, points[i].x);
    y1 = Math.max(y1, points[i].y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
