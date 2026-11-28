// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the intersection detection page. Points 0-1 form
// segment 0, points 2-3 segment 1, and so on; an odd last point is ignored.
// Segments are closed: touching at a single point counts as intersecting.
import { orient } from '../convex-hull/geom.js';

/** Segments from consecutive point pairs, each with its left (then top) end first. */
export function segmentsOf(points) {
  const out = [];
  for (let k = 0; 2 * k + 1 < points.length; k++) {
    const a = points[2 * k];
    const b = points[2 * k + 1];
    const [p, q] = a.x < b.x || (a.x === b.x && a.y <= b.y) ? [a, b] : [b, a];
    out.push({ id: k, p, q, ends: [2 * k, 2 * k + 1] });
  }
  return out;
}

const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
const between = (a, b, c) => Math.min(a, b) <= c && c <= Math.max(a, b);
const onSeg = (p, q, r) => between(p.x, q.x, r.x) && between(p.y, q.y, r.y);

/** Exact test for integer coordinates: do closed segments s and t share a point? */
export function intersects(s, t) {
  const d1 = sign(orient(s.p, s.q, t.p));
  const d2 = sign(orient(s.p, s.q, t.q));
  const d3 = sign(orient(t.p, t.q, s.p));
  const d4 = sign(orient(t.p, t.q, s.q));
  if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  if (d1 === 0 && onSeg(s.p, s.q, t.p)) return true;
  if (d2 === 0 && onSeg(s.p, s.q, t.q)) return true;
  if (d3 === 0 && onSeg(t.p, t.q, s.p)) return true;
  if (d4 === 0 && onSeg(t.p, t.q, s.q)) return true;
  return false;
}

/** Every intersecting pair [i, j] with i < j, in order: the reference answer. */
export function allPairs(points) {
  const segs = segmentsOf(points);
  const out = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) if (intersects(segs[i], segs[j])) out.push([i, j]);
  return out;
}

/** Drawing helpers: every segment as a line, with classes for some of them. */
export function segShapes(segs, cls = {}) {
  return segs.map((s) => ({ type: 'line', cls: cls[s.id] ?? 'muted', x1: s.p.x, y1: s.p.y, x2: s.q.x, y2: s.q.y }));
}

/** Label the first end of each segment with its number and hide the point indices. */
export function segLabels(segs) {
  return Object.fromEntries(segs.map((s) => [s.ends[0], `s${s.id}`]));
}

export const sortPairs = (pairs) => pairs.map(([a, b]) => (a < b ? [a, b] : [b, a])).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
