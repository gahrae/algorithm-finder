// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The nearest neighbour search page's code: algorithms (display order),
// input kind, example inputs and checks. Point 0 is the query point.
import * as bruteForce from './brute-force.js';
import * as grid from './grid.js';
import * as kdTree from './kd-tree.js';
import * as xSweep from './x-sweep.js';
import { dist2 } from './common.js';

export const algorithms = [bruteForce, grid, kdTree, xSweep];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'kd-tree'];
export const options = {
  startMark: true,
  hint: 'Point 0 (marked q) is the query; every method finds the closest of the other points. Click to add a point, drag to move it (try dragging q), shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'query only', input: [{ x: 100, y: 100 }] },
  { name: 'one other point', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'point on top of the query', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }, { x: 100, y: 100 }] },
  { name: 'ties', input: [{ x: 300, y: 200 }, { x: 200, y: 200 }, { x: 400, y: 200 }, { x: 300, y: 100 }, { x: 300, y: 300 }] },
  { name: 'all data points in one place', input: [{ x: 50, y: 50 }, { x: 300, y: 200 }, { x: 300, y: 200 }, { x: 300, y: 200 }] },
  { name: 'collinear, query far outside', input: [{ x: 590, y: 390 }, { x: 100, y: 100 }, { x: 200, y: 100 }, { x: 300, y: 100 }, { x: 400, y: 100 }] },
];

/** null if res.nearest is a closest point to the query. */
export function validate(points, res) {
  if (points.length < 2) return res.nearest === null ? null : 'there is no other point to report';
  const q = points[0];
  let want = Infinity;
  for (let i = 1; i < points.length; i++) want = Math.min(want, dist2(q, points[i]));
  const i = res.nearest;
  if (!Number.isInteger(i) || i < 1 || i >= points.length) return `reported ${i}, which is not a data point`;
  return dist2(q, points[i]) === want ? null : `point ${i} is not the closest (it is ${Math.sqrt(dist2(q, points[i])).toFixed(1)} away, the closest is ${Math.sqrt(want).toFixed(1)})`;
}

export function check(points, res) {
  const bad = validate(points, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'Closest point' };
}

export function resultsNote(points) {
  const n = points.length - 1;
  return n > 0 ? `${n} data points. Setup steps are paid once and reused by every later query: bucket inserts for the grid, sort comparisons for the tree and the x-sort.` : null;
}
