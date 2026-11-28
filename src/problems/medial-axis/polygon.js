// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Polygon helpers for the medial axis page: the input points, taken in
// order, are the corners of a simple polygon.

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

function segmentsTouch(a, b, c, d) {
  const d1 = cross(a, b, c);
  const d2 = cross(a, b, d);
  const d3 = cross(c, d, a);
  const d4 = cross(c, d, b);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (p, q, r) => Math.min(p.x, q.x) <= r.x && r.x <= Math.max(p.x, q.x) && Math.min(p.y, q.y) <= r.y && r.y <= Math.max(p.y, q.y);
  return (d1 === 0 && on(a, b, c)) || (d2 === 0 && on(a, b, d)) || (d3 === 0 && on(c, d, a)) || (d4 === 0 && on(c, d, b));
}

/** null if the points form a simple polygon (3+ corners, no edge crossings), else a reason. */
export function polygonProblem(poly) {
  const n = poly.length;
  if (n < 3) return null;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    if (a.x === b.x && a.y === b.y) return `corners ${i} and ${(i + 1) % n} are at the same place`;
    for (let j = i + 1; j < n; j++) {
      if (j === i || (j + 1) % n === i || j === (i + 1) % n) continue;
      if (segmentsTouch(a, b, poly[j], poly[(j + 1) % n])) return `edges ${i}–${(i + 1) % n} and ${j}–${(j + 1) % n} cross`;
    }
  }
  if (Math.abs(area(poly)) < 1e-9) return 'the polygon has no area';
  return null;
}

export function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Even-odd ray test. */
export function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/** Closest point to p on segment ab. */
export function closestOnSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0;
  const q = { x: a.x + t * dx, y: a.y + t * dy };
  return { q, d: Math.hypot(p.x - q.x, p.y - q.y) };
}

/** Distance from p to the polygon's boundary. */
export function boundaryDistance(p, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) best = Math.min(best, closestOnSegment(p, poly[i], poly[(i + 1) % poly.length]).d);
  return best;
}

/**
 * How far p is from being on the medial axis. A medial axis point has two
 * different closest boundary points at the same distance. We take the closest
 * boundary point c1 (distance d1), then the closest point on any edge whose
 * own closest point is not c1 (distance d2), and return d2 − d1. It is 0 on
 * the true medial axis and grows as p moves away from it.
 */
export function axisGap(p, poly) {
  const n = poly.length;
  const near = [];
  for (let i = 0; i < n; i++) near.push(closestOnSegment(p, poly[i], poly[(i + 1) % n]));
  let k = 0;
  for (let i = 1; i < n; i++) if (near[i].d < near[k].d) k = i;
  const c1 = near[k].q;
  let d2 = Infinity;
  for (let i = 0; i < n; i++) {
    if (i === k) continue;
    if (Math.hypot(near[i].q.x - c1.x, near[i].q.y - c1.y) < 0.5) continue; // same boundary point (a shared corner)
    d2 = Math.min(d2, near[i].d);
  }
  return d2 === Infinity ? 0 : d2 - near[k].d;
}

/** Summary numbers shared by every method: how many axis points, and how close they are to the true axis. */
export function quality(axis, poly) {
  if (!axis.length) return { 'Axis points': 0, 'Mean gap (px)': 0, 'Max gap (px)': 0 };
  const gaps = axis.map((p) => axisGap(p, poly));
  const mean = gaps.reduce((t, g) => t + g, 0) / gaps.length;
  return { 'Axis points': axis.length, 'Mean gap (px)': Math.round(mean * 10) / 10, 'Max gap (px)': Math.round(Math.max(...gaps) * 10) / 10 };
}

/** Shapes drawn on every step: the polygon, filled. */
export const polygonShapes = (poly) => (poly.length >= 3 ? [{ type: 'polygon', pts: poly, cls: 'region' }] : []);

/** The step fields that draw the polygon outline through the input points. */
export const outline = (poly) => (poly.length >= 2 ? { tour: poly.map((_, i) => i) } : {});

/** The largest inscribed circle among the axis points: the widest part of the shape. */
export function widest(axis, poly) {
  let best = null;
  for (const p of axis) {
    const r = boundaryDistance(p, poly);
    if (!best || r > best.r) best = { x: p.x, y: p.y, r };
  }
  return best;
}
