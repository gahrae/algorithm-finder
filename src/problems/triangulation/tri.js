// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for triangulating a point set: an exact in-circle test, checks and
// measurements. Triangles are [i, j, k] point indices, counterclockwise as
// drawn (orient > 0 from ../convex-hull/geom.js).
import { orient, samePoint, byXY, referenceHull } from '../convex-hull/geom.js';

export { orient };

/** Indices of the first point at each distinct location, sorted by x then y. */
export function distinctSorted(points) {
  const out = [];
  for (const i of byXY(points)) if (!out.length || !samePoint(points[out[out.length - 1]], points[i])) out.push(i);
  return out;
}

const big = (v) => (Number.isInteger(v) ? BigInt(v) : null);

/**
 * > 0 if d is strictly inside the circle through a, b, c (a, b, c
 * counterclockwise as drawn), < 0 outside, 0 on it. Exact for integer
 * coordinates (BigInt); plain floating point otherwise.
 */
export function inCircle(a, b, c, d) {
  const v = [a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y].map(big);
  if (v.every((x) => x !== null)) {
    const [ax, ay, bx, by, cx, cy, dx, dy] = v;
    const adx = ax - dx, ady = ay - dy, bdx = bx - dx, bdy = by - dy, cdx = cx - dx, cdy = cy - dy;
    const det = (adx * adx + ady * ady) * (bdx * cdy - cdx * bdy) - (bdx * bdx + bdy * bdy) * (adx * cdy - cdx * ady) + (cdx * cdx + cdy * cdy) * (adx * bdy - bdx * ady);
    // With y pointing down, counterclockwise as drawn is clockwise in the usual axes, so flip the sign.
    return det < 0n ? 1 : det > 0n ? -1 : 0;
  }
  const adx = a.x - d.x, ady = a.y - d.y, bdx = b.x - d.x, bdy = b.y - d.y, cdx = c.x - d.x, cdy = c.y - d.y;
  const det = (adx * adx + ady * ady) * (bdx * cdy - cdx * bdy) - (bdx * bdx + bdy * bdy) * (adx * cdy - cdx * ady) + (cdx * cdx + cdy * cdy) * (adx * bdy - bdx * ady);
  return -Math.sign(det) || 0;
}

/** Smallest angle, in degrees, over all triangles (null with no triangles). */
export function minAngle(points, tris) {
  let best = Infinity;
  for (const t of tris) {
    for (let k = 0; k < 3; k++) {
      const a = points[t[k]];
      const b = points[t[(k + 1) % 3]];
      const c = points[t[(k + 2) % 3]];
      const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - a.x, vy = c.y - a.y;
      const ang = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
      best = Math.min(best, (ang * 180) / Math.PI);
    }
  }
  return tris.length ? Math.round(best * 10) / 10 : null;
}

/** Twice the area of the convex hull (exact for integers). */
function hullArea2(points) {
  const h = referenceHull(points);
  let s = 0;
  for (let k = 0; k < h.length; k++) {
    const a = points[h[k]];
    const b = points[h[(k + 1) % h.length]];
    s += a.x * b.y - a.y * b.x;
  }
  return Math.abs(s);
}

/**
 * null if tris is a triangulation of the points: every triangle
 * counterclockwise with positive area, no edge used twice in the same
 * direction, triangles exactly fill the convex hull, every distinct
 * location is a corner, and no point lies inside a triangle.
 */
export function triangulationProblem(points, tris) {
  if (!Array.isArray(tris)) return 'no triangles returned';
  const dir = new Set();
  let area2 = 0;
  const used = new Set();
  for (const t of tris) {
    if (t.length !== 3 || t.some((i) => !Number.isInteger(i) || i < 0 || i >= points.length)) return 'a triangle lists an index that is not a point';
    const [a, b, c] = t.map((i) => points[i]);
    const o = orient(a, b, c);
    if (o <= 0) return `triangle ${t.join('-')} is not counterclockwise with positive area`;
    area2 += o;
    for (let k = 0; k < 3; k++) {
      const key = `${t[k]},${t[(k + 1) % 3]}`;
      if (dir.has(key)) return `edge ${key} is used twice in the same direction`;
      dir.add(key);
      used.add(t[k]);
    }
  }
  const want = hullArea2(points);
  if (Math.abs(area2 - want) > 1e-6 * Math.max(1, want)) return `triangles cover area ${area2 / 2} but the hull has area ${want / 2}`;
  if (want > 0) {
    for (const i of distinctSorted(points)) if (![...used].some((j) => samePoint(points[j], points[i]))) return `point ${i} is not a corner of any triangle`;
  }
  for (const t of tris) {
    const [a, b, c] = t.map((i) => points[i]);
    for (const p of points) if (orient(a, b, p) > 0 && orient(b, c, p) > 0 && orient(c, a, p) > 0) return `a point lies inside triangle ${t.join('-')}`;
  }
  return null;
}

/** null if no point is strictly inside the circumcircle of any triangle. */
export function delaunayProblem(points, tris) {
  for (const t of tris) {
    const [a, b, c] = t.map((i) => points[i]);
    for (let i = 0; i < points.length; i++) if (inCircle(a, b, c, points[i]) > 0) return `point ${i} is inside the circle through triangle ${t.join('-')}`;
  }
  return null;
}

/** Triangles as drawing shapes. */
export const triShapes = (points, tris, cls = 'region') => tris.map((t) => ({ type: 'polygon', cls, pts: t.map((i) => ({ x: points[i].x, y: points[i].y })) }));
