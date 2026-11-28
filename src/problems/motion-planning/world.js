// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for motion planning: reading the input, collision tests for
// a point robot among polygon obstacles, and a small Dijkstra.
//
// Input convention (points kind): point 0 is the start, point 1 is the goal,
// and every following group of 4 points is one obstacle, its corners in
// order around the shape. A trailing group of fewer than 4 points is ignored.
import { MinHeap } from '../../lib/heap.js';

export const W = 600;
export const H = 400;
export const GROUP = 4;
const EPS = 1e-9;

/** Split the points into start, goal and obstacle polygons. */
export function readWorld(points) {
  const start = points[0] ?? null;
  const goal = points[1] ?? null;
  const obstacles = [];
  const obstacleIdx = [];
  for (let k = 2; k + GROUP <= points.length; k += GROUP) {
    const idx = Array.from({ length: GROUP }, (_, j) => k + j);
    obstacleIdx.push(idx);
    obstacles.push(idx.map((i) => points[i]));
  }
  const unused = [];
  for (let i = 2 + obstacles.length * GROUP; i < points.length; i++) unused.push(i);
  return { start, goal, obstacles, obstacleIdx, unused };
}

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function onSegment(p, a, b) {
  if (Math.abs(cross(a, b, p)) > 1e-7 * Math.max(1, dist(a, b))) return false;
  return p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9;
}

/** True when p is strictly inside the polygon (points on its boundary are outside). Even-odd rule. */
export function strictlyInside(p, poly) {
  const n = poly.length;
  for (let i = 0; i < n; i++) if (onSegment(p, poly[i], poly[(i + 1) % n])) return false;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export const insideAny = (p, obstacles) => obstacles.some((poly) => strictlyInside(p, poly));

/**
 * Parameters t in [0, 1] where segment a-b meets segment c-d (touching and
 * overlapping included).
 */
function meetParams(a, b, c, d, out) {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x;
  const qp = { x: c.x - a.x, y: c.y - a.y };
  const rr = r.x * r.x + r.y * r.y;
  if (Math.abs(den) < EPS) {
    if (Math.abs(qp.x * r.y - qp.y * r.x) > 1e-7 * Math.max(1, Math.sqrt(rr))) return; // parallel, apart
    if (rr < EPS) return;
    for (const p of [c, d]) {
      const t = ((p.x - a.x) * r.x + (p.y - a.y) * r.y) / rr;
      if (t > 0 && t < 1) out.push(t);
    }
    return;
  }
  const t = (qp.x * s.y - qp.y * s.x) / den;
  const u = (qp.x * r.y - qp.y * r.x) / den;
  if (t > -EPS && t < 1 + EPS && u > -EPS && u < 1 + EPS) out.push(Math.min(1, Math.max(0, t)));
}

/**
 * True when the straight segment a-b never enters the inside of an obstacle.
 * Grazing a corner or sliding along an edge is allowed. The segment is cut
 * wherever it meets an obstacle edge, and the middle of every piece is tested.
 */
export function segmentFree(a, b, obstacles) {
  const ts = [0, 1];
  for (const poly of obstacles) {
    for (let i = 0; i < poly.length; i++) meetParams(a, b, poly[i], poly[(i + 1) % poly.length], ts);
  }
  ts.sort((x, y) => x - y);
  const L = dist(a, b);
  // Unit normal, to look just to each side of a piece that runs along an edge.
  const nx = L ? -(b.y - a.y) / L : 0;
  const ny = L ? (b.x - a.x) / L : 0;
  const OFF = 1e-4;
  for (let k = 1; k < ts.length; k++) {
    if (ts[k] - ts[k - 1] < 1e-9) continue;
    const t = (ts[k] + ts[k - 1]) / 2;
    const m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (insideAny(m, obstacles)) return false;
    // Running along the seam where two obstacles touch: blocked on both sides.
    if (insideAny({ x: m.x + nx * OFF, y: m.y + ny * OFF }, obstacles) && insideAny({ x: m.x - nx * OFF, y: m.y - ny * OFF }, obstacles)) return false;
  }
  // A zero-length segment: test the point itself.
  if (dist(a, b) < 1e-12) return !insideAny(a, obstacles);
  return true;
}

export function pathLength(path) {
  let L = 0;
  for (let i = 1; i < path.length; i++) L += dist(path[i - 1], path[i]);
  return L;
}

/**
 * Dijkstra on an adjacency list adj[u] = [{ v, w }]. Calls onSettle(u, d)
 * for each settled vertex. Returns { dist, prev, settled }.
 */
export function dijkstra(adj, s, t, onSettle) {
  const n = adj.length;
  const d = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const done = new Uint8Array(n);
  const heap = new MinHeap();
  let settled = 0;
  d[s] = 0;
  heap.push(0, s);
  while (heap.size) {
    const { value: u } = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    settled++;
    onSettle?.(u, d[u], prev);
    if (u === t) break;
    for (const { v, w } of adj[u]) {
      if (d[u] + w < d[v]) {
        d[v] = d[u] + w;
        prev[v] = u;
        heap.push(d[v], v);
      }
    }
  }
  return { dist: d, prev, settled };
}

export function walkBack(prev, s, t) {
  if (s === t) return [s];
  if (prev[t] === -1) return [];
  const out = [];
  for (let v = t; v !== -1; v = prev[v]) out.push(v);
  return out.reverse();
}

/** Obstacles drawn as shaded polygons, for every step. */
export const obstacleShapes = (obstacles) => obstacles.map((pts) => ({ type: 'polygon', pts, cls: 'region' }));

export const pathShape = (path, cls = 'good') => (path.length > 1 ? [{ type: 'polyline', pts: path, cls }] : []);

/** Common answer when there is nothing to plan, or start/goal are blocked. Returns null when planning can go ahead. */
export function trivial(world, trace, line, summaryBase) {
  const { start, goal, obstacles } = world;
  const shapes = obstacleShapes(obstacles);
  const fail = (note) => ({ found: false, path: [], length: Infinity, summary: { Found: false, 'Path length': '–', ...summaryBase }, trace: trace.finish({ line, shapes, note }) });
  if (!start || !goal) return fail('Add a start (point 0) and a goal (point 1).');
  if (insideAny(start, obstacles)) return fail('The start is inside an obstacle, so there is no path.');
  if (insideAny(goal, obstacles)) return fail('The goal is inside an obstacle, so there is no path.');
  return null;
}

export const round1 = (x) => Math.round(x * 10) / 10;
