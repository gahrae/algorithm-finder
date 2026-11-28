// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Small polygon helpers shared by the polygon partitioning and polygon
// simplification pages. A polygon is a list of {x, y} taken in order, with
// the last point joined back to the first.

/** Cross product of (b - a) and (c - a): > 0 means a, b, c turn left (counter-clockwise in maths axes). */
export function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Signed area (shoelace formula). Positive for counter-clockwise order in maths axes. */
export function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

export const area = (pts) => Math.abs(signedArea(pts));

/** Distance from p to the segment a-b. */
export function segmentDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** True if segments p1-p2 and q1-q2 share any point. */
export function segmentsTouch(p1, p2, q1, q2) {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (a, b, c) => Math.min(a.x, b.x) <= c.x && c.x <= Math.max(a.x, b.x) && Math.min(a.y, b.y) <= c.y && c.y <= Math.max(a.y, b.y);
  if (d1 === 0 && on(q1, q2, p1)) return true;
  if (d2 === 0 && on(q1, q2, p2)) return true;
  if (d3 === 0 && on(p1, p2, q1)) return true;
  if (d4 === 0 && on(p1, p2, q2)) return true;
  return false;
}

/** True if segments cross at a point inside both (not just touching at an end). */
export function segmentsCrossProperly(p1, p2, q1, q2) {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/**
 * Removes repeated points and vertices where the boundary goes straight on
 * (zero turn), so every remaining vertex is a real corner. Returns the
 * indices (into pts) of the vertices kept, in order.
 */
export function cleanIndices(pts) {
  let idx = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = idx[idx.length - 1];
    if (prev === undefined || pts[prev].x !== pts[i].x || pts[prev].y !== pts[i].y) idx.push(i);
  }
  while (idx.length > 1 && pts[idx[0]].x === pts[idx[idx.length - 1]].x && pts[idx[0]].y === pts[idx[idx.length - 1]].y) idx.pop();
  let changed = true;
  while (changed && idx.length >= 3) {
    changed = false;
    for (let k = 0; k < idx.length; k++) {
      const a = pts[idx[(k - 1 + idx.length) % idx.length]];
      const b = pts[idx[k]];
      const c = pts[idx[(k + 1) % idx.length]];
      if (cross(a, b, c) === 0) {
        idx = idx.filter((_, j) => j !== k);
        changed = true;
        break;
      }
    }
  }
  return idx;
}

/** True if the closed polygon has no two edges that touch, apart from neighbours at their shared corner. */
export function isSimple(pts) {
  const n = pts.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      const c = pts[j];
      const d = pts[(j + 1) % n];
      const adjacent = j === i + 1 || (i === 0 && j === n - 1);
      if (adjacent) {
        // Neighbouring edges share one corner; they must not fold back over each other.
        if (n === 3) continue;
        const shared = j === i + 1 ? b : a;
        const other1 = j === i + 1 ? a : b;
        const other2 = j === i + 1 ? d : c;
        if (cross(other1, shared, other2) === 0 && (other2.x - shared.x) * (other1.x - shared.x) + (other2.y - shared.y) * (other1.y - shared.y) > 0) return false;
        continue;
      }
      if (segmentsTouch(a, b, c, d)) return false;
    }
  }
  return true;
}

/** Strict test: is p inside triangle a, b, c (counter-clockwise), or on its edges? */
export function inTriangle(p, a, b, c) {
  return cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
}

/** A convex polygon (counter-clockwise, as point list): every turn is a left turn or straight. */
export function isConvex(pts) {
  const n = pts.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) if (cross(pts[i], pts[(i + 1) % n], pts[(i + 2) % n]) < 0) return false;
  return true;
}

/**
 * Prepares a polygon for the partitioning algorithms: drops repeated and
 * straight-on vertices, checks it is simple, and orders it counter-clockwise
 * (in maths axes; on screen, where y points down, that is clockwise).
 * Returns { ring: [original indices], error? }.
 */
export function preparePolygon(pts) {
  let ring = cleanIndices(pts);
  if (ring.length < 3) return { ring: [], error: null, degenerate: true };
  const poly = ring.map((i) => pts[i]);
  if (!isSimple(poly)) return { ring, error: 'The edges cross, so this is not a simple polygon. Move the points so no two edges cross.' };
  if (signedArea(poly) < 0) ring = ring.reverse();
  return { ring, error: null };
}
