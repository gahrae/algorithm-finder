// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared geometry for the linear programming page. The problem is
//   maximise c1·x + c2·y  subject to  a·x + b·y ≤ r  (one row [a, b, r] each)
//   and x ≥ 0, y ≥ 0.
// Lines are the constraint boundaries plus the two axes.

export const EPS = 1e-9;

/** Every constraint as { a, b, r, name }, including x ≥ 0 and y ≥ 0 written as −x ≤ 0, −y ≤ 0. */
export function halfPlanes({ matrix }) {
  const rows = (matrix ?? []).map(([a = 0, b = 0, r = 0], i) => ({ a, b, r, name: `constraint ${i + 1}`, index: i }));
  return [...rows, { a: -1, b: 0, r: 0, name: 'x ≥ 0', index: -1 }, { a: 0, b: -1, r: 0, name: 'y ≥ 0', index: -2 }];
}

export const value = (c, p) => (c[0] ?? 0) * p.x + (c[1] ?? 0) * p.y;

export function feasible(planes, p, tol = 1e-7) {
  return planes.every((h) => h.a * p.x + h.b * p.y <= h.r + tol * Math.max(1, Math.abs(h.r)));
}

/** Where the boundary lines of two half-planes cross, or null if parallel. */
export function intersect(h, k) {
  const det = h.a * k.b - h.b * k.a;
  if (Math.abs(det) < EPS) return null;
  return { x: (h.r * k.b - h.b * k.r) / det, y: (h.a * k.r - h.r * k.a) / det };
}

/**
 * Is the objective unbounded on a non-empty feasible region? The region lies
 * in the quarter-plane x, y ≥ 0, so its directions of escape are d ≥ 0 with
 * a·dx + b·dy ≤ 0 for every constraint; it is enough to try the axis
 * directions and the directions along each constraint line.
 */
export function unboundedDirection(input) {
  const c = input.c ?? [0, 0];
  const rows = halfPlanes(input).filter((h) => h.index >= 0);
  const dirs = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (const h of rows) dirs.push({ x: h.b, y: -h.a }, { x: -h.b, y: h.a });
  for (const d of dirs) {
    const len = Math.hypot(d.x, d.y);
    if (len < EPS) continue;
    const u = { x: d.x / len, y: d.y / len };
    if (u.x < -EPS || u.y < -EPS) continue;
    if (rows.some((h) => h.a * u.x + h.b * u.y > EPS)) continue;
    if (value(c, u) > EPS) return u;
  }
  return null;
}

/** Corners of the feasible region clipped to a box, in order (for drawing). */
export function feasiblePolygon(input, maxX, maxY) {
  let poly = [{ x: 0, y: 0 }, { x: maxX, y: 0 }, { x: maxX, y: maxY }, { x: 0, y: maxY }];
  for (const h of halfPlanes(input)) {
    const out = [];
    const inside = (p) => h.a * p.x + h.b * p.y <= h.r + 1e-9;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      if (inside(p)) out.push(p);
      if (inside(p) !== inside(q)) {
        const fp = h.a * p.x + h.b * p.y - h.r;
        const fq = h.a * q.x + h.b * q.y - h.r;
        const t = fp / (fp - fq);
        out.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) });
      }
    }
    poly = out;
    if (!poly.length) break;
  }
  return poly;
}

export const round = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
};
export const pt = (p) => `(${round(p.x)}, ${round(p.y)})`;

/** The answer every algorithm returns. */
export function answer(status, point, input, extra, trace) {
  const v = point ? value(input.c, point) : null;
  return {
    status,
    point,
    value: v,
    summary: { Result: status === 'optimal' ? `${pt(point)}, value ${round(v)}` : status, ...extra },
    trace,
  };
}
