// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The triangulation page's code: algorithms (display order), input kind,
// example inputs and checks.
import * as sweep from './sweep.js';
import * as flip from './flip.js';
import * as bowyerWatson from './bowyer-watson.js';
import { triangulationProblem, delaunayProblem } from './tri.js';

export const algorithms = [sweep, flip, bowyerWatson];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['sweep', 'bowyer-watson'];
export const options = {
  startMark: false,
  hint: 'Click empty space to add a point. Drag a point to move it. Shift-click or right-click a point to delete it. Every method covers the convex hull of the points with triangles whose corners are the points; repeated points are used once.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'three in a line', input: [{ x: 100, y: 100 }, { x: 200, y: 150 }, { x: 300, y: 200 }] },
  { name: 'triangle', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'duplicates', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 100, y: 100 }, { x: 200, y: 300 }, { x: 300, y: 100 }] },
  { name: 'collinear start, then off the line', input: [{ x: 100, y: 200 }, { x: 200, y: 200 }, { x: 300, y: 200 }, { x: 400, y: 100 }, { x: 400, y: 300 }] },
  { name: 'vertical line then a point', input: [{ x: 100, y: 100 }, { x: 100, y: 200 }, { x: 100, y: 300 }, { x: 200, y: 200 }] },
  { name: 'square with centre', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 300 }, { x: 200, y: 200 }] },
];

/** null if res.triangles is a triangulation of the points (and Delaunay, for the Delaunay methods). */
export function validate(points, res) {
  const bad = triangulationProblem(points, res.triangles);
  if (bad) return bad;
  return res.delaunay ? delaunayProblem(points, res.triangles) : null;
}

export function check(points, res) {
  const bad = triangulationProblem(points, res.triangles);
  if (bad) return { ok: false, text: bad };
  return delaunayProblem(points, res.triangles) ? { ok: true, text: 'Valid, not Delaunay' } : { ok: true, text: 'Valid and Delaunay' };
}

export function resultsNote(points) {
  return points.length >= 3 ? 'A triangulation of n points with h of them on the hull boundary always has 2n − h − 2 triangles; the methods differ in their shape.' : null;
}
