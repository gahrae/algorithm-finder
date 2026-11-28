// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for line arrangements. Each pair of input points
// (0 and 1, 2 and 3, ...) defines one line a·x + b·y = c. With integer
// coordinates every crossing point is an exact fraction, so vertices that
// coincide are recognised exactly rather than with a tolerance.
import { VIEW_W, VIEW_H } from '../../viz/points-view.js';

const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

const isInt = (v) => Number.isInteger(v);

/** Lines from point pairs. Pairs with equal points, and repeats of a line already given, are skipped. */
export function parseLines(points) {
  const lines = [];
  const skipped = [];
  const seen = new Set();
  for (let k = 0; k + 1 < points.length; k += 2) {
    const p = points[k];
    const q = points[k + 1];
    let a = q.y - p.y;
    let b = p.x - q.x;
    if (a === 0 && b === 0) {
      skipped.push({ k: k / 2, why: 'its two points are the same' });
      continue;
    }
    let c = a * p.x + b * p.y;
    let key;
    if (isInt(a) && isInt(b) && isInt(c)) {
      const g = gcd(gcd(a, b), c) || 1;
      const s = a < 0 || (a === 0 && b < 0) ? -1 : 1;
      key = `${(s * a) / g},${(s * b) / g},${(s * c) / g}`;
    } else {
      const n = Math.hypot(a, b);
      const s = a < 0 || (a === 0 && b < 0) ? -1 : 1;
      key = [a, b, c].map((v) => ((s * v) / n).toFixed(9)).join(',');
    }
    if (seen.has(key)) {
      skipped.push({ k: k / 2, why: 'it is the same line as an earlier one' });
      continue;
    }
    seen.add(key);
    lines.push({ a, b, c, p: k, q: k + 1, id: lines.length, name: `L${k / 2 + 1}` });
  }
  return { lines, skipped };
}

/** Crossing point of two lines, with an exact key, or null if they are parallel. */
export function cross(l, m) {
  const d = l.a * m.b - m.a * l.b;
  if (d === 0) return null;
  const xn = l.c * m.b - m.c * l.b;
  const yn = l.a * m.c - m.a * l.c;
  let key;
  if (isInt(d) && isInt(xn) && isInt(yn)) {
    const s = d < 0 ? -1 : 1;
    const g = gcd(gcd(xn, yn), d) || 1;
    key = `${(s * xn) / g}/${(s * yn) / g}/${(s * d) / g}`;
  } else key = `${(xn / d).toFixed(7)},${(yn / d).toFixed(7)}`;
  return { x: xn / d, y: yn / d, key };
}

/** Position of a point along a line, for sorting crossings in order. */
export const along = (l, pt) => -l.b * pt.x + l.a * pt.y;

/** The part of a line inside the drawing area, as a 'line' shape. */
export function lineShape(l, cls = 'muted', W = VIEW_W, H = VIEW_H) {
  const pts = [];
  const add = (x, y) => {
    if (x >= -1e-9 && x <= W + 1e-9 && y >= -1e-9 && y <= H + 1e-9 && !pts.some((q) => Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - y) < 1e-6)) pts.push({ x, y });
  };
  if (l.b !== 0) {
    add(0, l.c / l.b);
    add(W, (l.c - l.a * W) / l.b);
  }
  if (l.a !== 0) {
    add(l.c / l.a, 0);
    add((l.c - l.b * H) / l.a, H);
  }
  if (pts.length < 2) return null;
  return { type: 'line', x1: pts[0].x, y1: pts[0].y, x2: pts[1].x, y2: pts[1].y, cls };
}

/** Exact vertex, edge and face counts, from the crossings of every pair. */
export function reference(points) {
  const { lines } = parseLines(points);
  const verts = new Map(); // key -> set of line ids
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const p = cross(lines[i], lines[j]);
      if (!p) continue;
      if (!verts.has(p.key)) verts.set(p.key, new Set());
      verts.get(p.key).add(i).add(j);
    }
  }
  return countsFrom(lines.length, verts);
}

/**
 * From the vertices and the lines through each one:
 *   V = number of distinct crossing points
 *   E = n + sum over vertices of (lines through it), since each line is cut
 *       into (vertices on it + 1) pieces
 *   F = 1 + n + sum over vertices of (lines through it − 1)
 * These satisfy V − E + F = 1.
 */
export function countsFrom(n, verts) {
  let incidences = 0;
  let multi = 0;
  for (const s of verts.values()) {
    incidences += s.size;
    if (s.size > 2) multi++;
  }
  const V = verts.size;
  return { vertices: V, edges: n + incidences, faces: 1 + n + incidences - V, n, multi };
}

/** The general-position (simple arrangement) numbers for n lines. */
export const simpleCounts = (n) => ({ vertices: (n * (n - 1)) / 2, edges: n * n, faces: (n * (n + 1)) / 2 + 1 });

/** Every input point in a muted colour, with the line's name on its first point. */
export function pointStyle(points, lines) {
  const pointLabel = {};
  for (const l of lines) {
    pointLabel[l.p] = l.name;
    pointLabel[l.q] = '';
  }
  return { pointLabel, hideIndexLabels: true };
}
