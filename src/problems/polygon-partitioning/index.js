// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The polygon partitioning problem's code: algorithms (display order), input
// kind, example inputs and checks. The input is a list of points taken in
// order as a polygon.
import * as earClipping from './ear-clipping.js';
import * as hertelMehlhorn from './hertel-mehlhorn.js';
import * as exactConvex from './exact-convex.js';
import { area, isConvex, preparePolygon, signedArea } from './polygon.js';
import { reflexVertices } from './pieces.js';

export const algorithms = [earClipping, hertelMehlhorn, exactConvex];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['ear-clipping', 'hertel-mehlhorn'];
export const options = {
  startMark: false,
  maxPoints: 60,
  hint: 'The points are joined in order to make the polygon, and the last point joins back to the first. Click empty space to add a corner at the end, drag a corner to move it, shift-click or right-click to delete one. Keep the edges from crossing. Red corners are reflex (inside angle over 180°).',
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'triangle', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'all on one line', input: [{ x: 100, y: 100 }, { x: 200, y: 150 }, { x: 300, y: 200 }, { x: 400, y: 250 }] },
  { name: 'repeated point and straight corner', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 500, y: 100 }, { x: 500, y: 300 }, { x: 100, y: 300 }] },
  { name: 'edges cross (bow tie)', input: [{ x: 100, y: 100 }, { x: 400, y: 300 }, { x: 400, y: 100 }, { x: 100, y: 300 }] },
  { name: 'clockwise square', input: [{ x: 100, y: 100 }, { x: 100, y: 300 }, { x: 300, y: 300 }, { x: 300, y: 100 }] },
];

/** null if the pieces are convex, made of the polygon's corners, and exactly cover its area. */
export function validate(pts, res) {
  if (!Array.isArray(res.pieces)) return 'no pieces returned';
  const { ring, error } = preparePolygon(pts);
  if (error) return 'returned pieces for a polygon that is not simple';
  if (ring.length < 3) return res.pieces.length ? 'pieces returned for a degenerate polygon' : null;
  const corners = new Set(ring);
  let total = 0;
  for (const p of res.pieces) {
    if (p.length < 3 || p.some((i) => !corners.has(i))) return 'a piece uses a point that is not a corner of the polygon';
    const poly = p.map((i) => pts[i]);
    const oriented = signedArea(poly) < 0 ? poly.slice().reverse() : poly;
    if (!isConvex(oriented)) return `piece ${p.join('-')} is not convex`;
    total += area(poly);
  }
  const want = area(ring.map((i) => pts[i]));
  if (Math.abs(total - want) > 1e-6 * Math.max(1, want)) return `pieces cover area ${total.toFixed(1)}, polygon has ${want.toFixed(1)}`;
  if (res.summary?.Pieces !== res.pieces.length) return 'summary piece count is wrong';
  return null;
}

export function check(pts, res) {
  return validate(pts, res) ? { ok: false, text: 'Invalid pieces' } : { ok: true, text: 'Convex pieces cover the polygon' };
}

export function resultsNote(pts) {
  const { ring, error } = preparePolygon(pts);
  if (error || ring.length < 3) return null;
  const r = reflexVertices(pts, ring).length;
  return `${ring.length} corners, ${r} reflex. Any triangulation has ${ring.length - 2} triangles.`;
}
