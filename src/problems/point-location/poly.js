// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the point location page. Point 0 is the query; points
// 1, 2, ... are the polygon's corners in order, and the last joins the first.
import { orient } from '../convex-hull/geom.js';

export { orient };

/** The query and the polygon corners from the playground's points. */
export function split(points) {
  return { q: points[0] ?? null, poly: points.slice(1) };
}

/** True if q lies on the segment from r to s (exact for integer coordinates). */
export function onSegment(q, r, s) {
  return orient(r, s, q) === 0 && q.x >= Math.min(r.x, s.x) && q.x <= Math.max(r.x, s.x) && q.y >= Math.min(r.y, s.y) && q.y <= Math.max(r.y, s.y);
}

/**
 * Reference answer, checked by validate(): 'boundary', 'inside' or 'outside'
 * under the given rule ('even-odd' or 'nonzero'), or 'none' with no query.
 */
export function locate(points, rule) {
  const { q, poly } = split(points);
  if (!q) return 'none';
  const n = poly.length;
  let crossings = 0;
  let wind = 0;
  for (let i = 0; i < n; i++) {
    const r = poly[i];
    const s = poly[(i + 1) % n];
    if (onSegment(q, r, s)) return 'boundary';
    if ((r.x <= q.x) === (s.x <= q.x)) continue;
    const [a, b] = r.x < s.x ? [r, s] : [s, r];
    if (orient(a, b, q) < 0) {
      crossings++;
      wind += r.x < s.x ? 1 : -1;
    }
  }
  const inside = rule === 'even-odd' ? crossings % 2 === 1 : wind !== 0;
  return inside ? 'inside' : 'outside';
}

/** The upward ray from the query to the top of the drawing, as a shape. */
export const rayShape = (q) => ({ type: 'line', cls: 'query', x1: q.x, y1: q.y, x2: q.x, y2: 0 });

/** Point indices of the polygon (1..n-1), for drawing it as a closed tour. */
export const polyIds = (points) => points.map((_, i) => i).slice(1);
