// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the Minkowski sum page: splitting the input into two
// point sets, convex hulls, and drawing.

/** Points left of this x belong to A, the rest to B. */
export const SPLIT_X = 300;

/** Split the input: A = points with x < 300, B = the rest. */
export function splitInput(points) {
  const A = [];
  const B = [];
  for (const p of points) (p.x < SPLIT_X ? A : B).push({ x: p.x, y: p.y });
  return { A, B };
}

/** B is drawn and summed relative to its centre, so A + B appears around A. */
export function centreOf(pts) {
  if (!pts.length) return { x: 0, y: 0 };
  return { x: pts.reduce((t, p) => t + p.x, 0) / pts.length, y: pts.reduce((t, p) => t + p.y, 0) / pts.length };
}

export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const cross = (u, v) => u.x * v.y - u.y * v.x;

/**
 * Convex hull by Andrew's monotone chain. Returns the corners in
 * counterclockwise order (in maths axes, y up) without collinear points.
 * `count` is called once per orientation test.
 */
export function convexHull(points, count = () => {}, onStep = null) {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y).filter((p, i, a) => i === 0 || p.x !== a[i - 1].x || p.y !== a[i - 1].y);
  if (pts.length < 3) return pts;
  const turn = (o, a, b) => {
    count();
    return cross(sub(a, o), sub(b, o));
  };
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
    onStep?.(lower);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
    onStep?.([...lower.slice(0, -1), ...upper]);
  }
  lower.pop();
  upper.pop();
  const hull = [...lower, ...upper];
  // All points on one line: the hull is the segment between the two ends.
  return hull.length >= 2 && hull.every((p, i) => i < 2 || cross(sub(hull[1], hull[0]), sub(p, hull[0])) === 0) ? [pts[0], pts[pts.length - 1]] : hull;
}

/** Base shapes for every step: the split line, A and B with their hulls. */
export function baseShapes(A, B, hullA, hullB) {
  const out = [{ type: 'line', x1: SPLIT_X, y1: 0, x2: SPLIT_X, y2: 400, cls: 'split' }];
  if (hullA?.length >= 2) out.push({ type: 'polygon', pts: hullA, cls: 'region' });
  if (hullB?.length >= 2) out.push({ type: 'polygon', pts: hullB, cls: 'region' });
  out.push({ type: 'text', x: 10, y: 18, text: `A (${A.length} points)`, cls: 'muted' });
  out.push({ type: 'text', x: SPLIT_X + 10, y: 18, text: `B (${B.length} points)`, cls: 'muted' });
  return out;
}

/** Move a sum vertex a + b back by B's centre so it is drawn around A. */
export const toView = (q, c) => ({ x: q.x - c.x, y: q.y - c.y });
