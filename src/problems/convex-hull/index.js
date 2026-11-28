// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The convex hull problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as giftWrapping from './gift-wrapping.js';
import * as grahamScan from './graham-scan.js';
import * as monotoneChain from './monotone-chain.js';
import * as quickhull from './quickhull.js';
import { hullProblem } from './geom.js';

export const algorithms = [giftWrapping, grahamScan, monotoneChain, quickhull];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['gift-wrapping', 'graham-scan'];
export const options = {
  startMark: false,
  hint: 'Click empty space to add a point. Drag a point to move it. Shift-click or right-click a point to delete it. The hull is listed counterclockwise as drawn; points lying on a hull edge are not counted as corners.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'same place twice', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }] },
  { name: 'all collinear', input: [{ x: 300, y: 200 }, { x: 100, y: 100 }, { x: 500, y: 300 }, { x: 200, y: 150 }] },
  { name: 'vertical line', input: [{ x: 200, y: 300 }, { x: 200, y: 100 }, { x: 200, y: 200 }] },
  { name: 'duplicates on the hull', input: [{ x: 100, y: 100 }, { x: 400, y: 100 }, { x: 100, y: 100 }, { x: 250, y: 300 }, { x: 400, y: 100 }, { x: 250, y: 150 }] },
  { name: 'square with edge midpoints', input: [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 200 }, { x: 300, y: 300 }, { x: 200, y: 300 }, { x: 100, y: 300 }, { x: 100, y: 200 }, { x: 200, y: 200 }] },
];

/** null if res.hull is the convex hull, in counterclockwise order on screen. */
export function validate(points, res) {
  return hullProblem(points, res.hull);
}

export function check(points, res) {
  const bad = validate(points, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'Correct hull' };
}

export function resultsNote(points) {
  const n = points.length;
  return n > 1 ? `${n} points. For reference, n·log₂ n ≈ ${Math.round(n * Math.log2(n))}.` : null;
}
