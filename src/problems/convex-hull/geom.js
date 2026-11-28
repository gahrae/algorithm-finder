// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Small plane-geometry helpers shared by the geometry problems.
//
// The drawing area has y pointing down, as on a screen. orient() flips the
// sign of the usual cross product so that "counterclockwise" means
// counterclockwise as you see it on the page.

/** > 0 if a, b, c turn counterclockwise on screen, < 0 if clockwise, 0 if collinear. */
export function orient(a, b, c) {
  return (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
}

/** An orientation test that counts how often it is called. */
export function makeCounter() {
  const c = {
    tests: 0,
    orient(a, b, c2) {
      c.tests++;
      return orient(a, b, c2);
    },
  };
  return c;
}

export const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const samePoint = (a, b) => a.x === b.x && a.y === b.y;

/** Point indices sorted by x, then y. */
export function byXY(points) {
  return points.map((_, i) => i).sort((i, j) => points[i].x - points[j].x || points[i].y - points[j].y || i - j);
}

/**
 * Reference convex hull (monotone chain, no counting), used to check answers.
 * Returns indices of the hull's corners in counterclockwise order on screen,
 * starting from the leftmost (then topmost) point. Points on an edge are left out.
 */
export function referenceHull(points) {
  const idx = byXY(points);
  const uniq = [];
  for (const i of idx) if (!uniq.length || !samePoint(points[uniq[uniq.length - 1]], points[i])) uniq.push(i);
  if (uniq.length < 3) return uniq;
  const chain = (order) => {
    const st = [];
    for (const i of order) {
      while (st.length >= 2 && orient(points[st[st.length - 2]], points[st[st.length - 1]], points[i]) <= 0) st.pop();
      st.push(i);
    }
    st.pop();
    return st;
  };
  const hull = [...chain(uniq), ...chain([...uniq].reverse())];
  return hull.length >= 2 ? hull : [uniq[0], uniq[uniq.length - 1]];
}

/**
 * null if `hull` (point indices) is the convex hull of `points`: its corners
 * in counterclockwise order on screen, each once, no point outside, no
 * corner on a straight stretch. Otherwise a short reason.
 */
export function hullProblem(points, hull) {
  if (!Array.isArray(hull)) return 'no hull returned';
  const want = referenceHull(points);
  if (hull.length !== want.length) return `hull has ${hull.length} corners but should have ${want.length}`;
  if (hull.some((i) => !Number.isInteger(i) || i < 0 || i >= points.length)) return 'hull lists an index that is not a point';
  const P = hull.map((i) => points[i]);
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) if (samePoint(P[a], P[b])) return 'hull lists the same location twice';
  if (hull.length === 1) return points.every((p) => samePoint(p, P[0])) ? null : 'a single corner cannot cover different points';
  if (hull.length === 2) {
    const [a, b] = P;
    const ok = points.every((p) => orient(a, b, p) === 0 && p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x) && p.y >= Math.min(a.y, b.y) && p.y <= Math.max(a.y, b.y));
    return ok ? null : 'two corners, but not every point lies between them';
  }
  for (let k = 0; k < P.length; k++) {
    const a = P[k];
    const b = P[(k + 1) % P.length];
    const c = P[(k + 2) % P.length];
    if (orient(a, b, c) <= 0) return `corner ${hull[(k + 1) % P.length]} is not a counterclockwise convex turn`;
    for (const p of points) if (orient(a, b, p) < 0) return `a point lies outside hull edge ${hull[k]}-${hull[(k + 1) % P.length]}`;
  }
  return null;
}

/**
 * Stable merge sort that calls cmp(a, b) (negative, zero or positive), so
 * algorithms can count their comparisons the same way in every browser.
 */
export function mergeSort(arr, cmp) {
  if (arr.length < 2) return [...arr];
  const mid = arr.length >> 1;
  const left = mergeSort(arr.slice(0, mid), cmp);
  const right = mergeSort(arr.slice(mid), cmp);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) out.push(cmp(right[j], left[i]) < 0 ? right[j++] : left[i++]);
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}

/** Corner coordinates of a list of point indices, for drawing shapes. */
export const coords = (points, ids) => ids.map((i) => ({ x: points[i].x, y: points[i].y }));
