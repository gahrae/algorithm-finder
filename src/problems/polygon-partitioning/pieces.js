// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Drawing and bookkeeping shared by the polygon partitioning algorithms.
import { cross, segmentsTouch } from './polygon.js';

/** Shapes for a trace step: the polygon, the finished pieces and an optional highlighted piece. */
export function pieceShapes(pts, ring, pieces = [], { current = null, currentCls = 'query', diagonals = [], diagonalCls = 'split' } = {}) {
  const shapes = [];
  if (ring.length >= 3) shapes.push({ type: 'polygon', cls: 'region', pts: ring.map((i) => pts[i]) });
  for (const p of pieces) shapes.push({ type: 'polygon', cls: 'hull', pts: p.map((i) => pts[i]) });
  for (const [a, b] of diagonals) shapes.push({ type: 'line', cls: diagonalCls, x1: pts[a].x, y1: pts[a].y, x2: pts[b].x, y2: pts[b].y });
  if (current) shapes.push({ type: 'polygon', cls: currentCls, pts: current.map((i) => pts[i]) });
  return shapes;
}

/** Indices (original numbering) of the reflex corners of a counter-clockwise ring. */
export function reflexVertices(pts, ring) {
  const n = ring.length;
  const out = [];
  for (let k = 0; k < n; k++) {
    if (cross(pts[ring[(k - 1 + n) % n]], pts[ring[k]], pts[ring[(k + 1) % n]]) < 0) out.push(ring[k]);
  }
  return out;
}

/** pointClass marking reflex corners red. */
export const reflexClass = (reflex) => Object.fromEntries(reflex.map((i) => [i, 'bad']));

/**
 * Is the segment between ring positions i and j a diagonal: inside the
 * polygon and touching the boundary only at its two ends?
 */
export function isDiagonal(pts, ring, i, j) {
  const n = ring.length;
  if (i === j || (i + 1) % n === j || (j + 1) % n === i) return false;
  const v = pts[ring[i]];
  const w = pts[ring[j]];
  if (!inCone(pts[ring[(i - 1 + n) % n]], v, pts[ring[(i + 1) % n]], w)) return false;
  if (!inCone(pts[ring[(j - 1 + n) % n]], w, pts[ring[(j + 1) % n]], v)) return false;
  for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n;
    if (k === i || k === j || k2 === i || k2 === j) continue;
    if (segmentsTouch(v, w, pts[ring[k]], pts[ring[k2]])) return false;
  }
  return true;
}

/** Does the direction from v towards w start inside the polygon, given v's neighbours p (before) and q (after)? */
function inCone(p, v, q, w) {
  if (cross(p, v, q) > 0) return cross(v, q, w) > 0 && cross(v, w, p) > 0;
  return !(cross(v, p, w) >= 0 && cross(v, w, q) >= 0);
}

/**
 * Splits the polygon `ring` (original indices) along non-crossing diagonals
 * [[a, b], ...] (original indices) into pieces, each listed in ring order.
 */
export function splitByDiagonals(ring, diagonals) {
  let pieces = [ring.slice()];
  for (const [a, b] of diagonals) {
    const k = pieces.findIndex((p) => p.includes(a) && p.includes(b));
    if (k < 0) continue;
    const p = pieces[k];
    const ia = p.indexOf(a);
    const ib = p.indexOf(b);
    const [lo, hi] = ia < ib ? [ia, ib] : [ib, ia];
    const one = p.slice(lo, hi + 1);
    const two = [...p.slice(hi), ...p.slice(0, lo + 1)];
    pieces.splice(k, 1, one, two);
  }
  return pieces;
}
