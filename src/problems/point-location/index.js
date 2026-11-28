// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The point location page's code: algorithms (display order), input kind,
// example inputs and checks. Point 0 is the query point; the other points
// are the polygon's corners in order.
import * as rayCasting from './ray-casting.js';
import * as windingNumber from './winding-number.js';
import * as angleSummation from './angle-summation.js';
import * as convexBinarySearch from './convex-binary-search.js';
import { locate } from './poly.js';

export const algorithms = [rayCasting, windingNumber, angleSummation, convexBinarySearch];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['ray-casting', 'winding-number'];
export const options = {
  startMark: true,
  hint: 'Point 0 (marked) is the query. Points 1, 2, 3, ... are the polygon corners in order, and the last joins back to point 1. Click to add a corner at the end, drag to move, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'query only', input: [{ x: 100, y: 100 }] },
  { name: 'one corner, same place as the query', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }] },
  { name: 'two corners, query on the segment', input: [{ x: 200, y: 200 }, { x: 100, y: 100 }, { x: 300, y: 300 }] },
  { name: 'flat triangle (all corners on a line)', input: [{ x: 200, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 400, y: 100 }] },
  { name: 'query on a corner', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'repeated corner', input: [{ x: 200, y: 150 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'query level with a horizontal edge', input: [{ x: 50, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'clockwise triangle, query inside', input: [{ x: 200, y: 150 }, { x: 100, y: 100 }, { x: 200, y: 300 }, { x: 300, y: 100 }] },
];

/** null if res.location matches the exact answer under the rule the algorithm uses. */
export function validate(points, res) {
  const want = locate(points, res.rule);
  return res.location === want ? null : `answered ${res.location} but under the ${res.rule} rule q is ${want}`;
}

export function check(points, res) {
  const bad = validate(points, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: `Correct (${res.rule} rule)` };
}

export function resultsNote(points) {
  return points.length > 1 ? `Polygon with ${points.length - 1} corners.` : null;
}
