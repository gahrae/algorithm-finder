// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the Voronoi page: clipping a cell by a perpendicular bisector,
// and checking an answer by sampling the drawing area.

export const BOX = { x0: 0, y0: 0, x1: 600, y1: 400 };
export const boxPolygon = () => [{ x: BOX.x0, y: BOX.y0 }, { x: BOX.x1, y: BOX.y0 }, { x: BOX.x1, y: BOX.y1 }, { x: BOX.x0, y: BOX.y1 }];

const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/**
 * Keep the part of convex polygon `poly` that is at least as close to s as
 * to t: the half-plane (t − s)·x ≤ (|t|² − |s|²) / 2. Sutherland–Hodgman
 * clipping against one line.
 */
export function clipByBisector(poly, s, t) {
  if (s.x === t.x && s.y === t.y) return poly; // same place: no bisector
  const nx = t.x - s.x;
  const ny = t.y - s.y;
  const c = (t.x * t.x + t.y * t.y - s.x * s.x - s.y * s.y) / 2;
  const side = (p) => nx * p.x + ny * p.y - c; // ≤ 0 means keep
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sa = side(a);
    const sb = side(b);
    if (sa <= 0) out.push(a);
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) {
      const k = sa / (sa - sb);
      out.push({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) });
    }
  }
  return out;
}

/** True if p is inside or on convex polygon poly (either orientation), with a small tolerance. */
function inConvex(poly, p) {
  let pos = false;
  let neg = false;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const cr = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    const tol = 1e-7 * Math.hypot(b.x - a.x, b.y - a.y);
    if (cr > tol) pos = true;
    if (cr < -tol) neg = true;
  }
  return !(pos && neg);
}

/** Sample positions: a 24 × 16 lattice over the box, off the grid lines. */
export const samples = () => Array.from({ length: 24 * 16 }, (_, k) => ({ x: 12.5 + (k % 24) * 25, y: 12.5 + Math.floor(k / 24) * 25 }));

/**
 * null if the answer describes the Voronoi diagram:
 * - res.cells: one convex polygon (or null) per site; every sample must be
 *   in some cell, and that cell's site must be a nearest site; or
 * - res.grid: { size, cols, rows, owner } nearest site per grid square,
 *   checked at each square's centre.
 */
export function voronoiProblem(points, res) {
  if (!points.length) return (res.cells ?? []).length || res.grid?.owner?.length ? 'no sites, so there should be no cells' : null;
  const nearest = (q) => Math.min(...points.map((p) => d2(p, q)));
  if (res.grid) {
    const { size, cols, owner } = res.grid;
    for (let k = 0; k < owner.length; k++) {
      const q = { x: (k % cols) * size + size / 2, y: Math.floor(k / cols) * size + size / 2 };
      const o = owner[k];
      if (!(o >= 0 && o < points.length) || d2(points[o], q) > nearest(q) + 1e-9) return `square ${k} is given to site ${o}, which is not the nearest`;
    }
    return null;
  }
  if (!Array.isArray(res.cells) || res.cells.length !== points.length) return 'there must be one cell per site';
  for (const q of samples()) {
    const best = nearest(q);
    const owners = res.cells.map((c, i) => (c && c.length >= 3 && inConvex(c, q) ? i : -1)).filter((i) => i >= 0);
    if (!owners.length) return `no cell covers (${q.x}, ${q.y})`;
    for (const i of owners) if (d2(points[i], q) > best * (1 + 1e-9) + 1e-6) return `(${q.x}, ${q.y}) is in the cell of site ${i}, but another site is nearer`;
  }
  return null;
}

/** Cells as drawing shapes. */
export const cellShapes = (cells, cls = 'region') => cells.filter((c) => c && c.length >= 3).map((c) => ({ type: 'polygon', cls, pts: c }));
