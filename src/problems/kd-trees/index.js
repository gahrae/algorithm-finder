// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The kd-tree problem's code: algorithms (display order), input kind, example
// inputs and checks. Point 0 is the query; the job is to find the data point
// nearest to it.
import * as bruteForce from './brute-force.js';
import * as kdTree from './kd-tree.js';
import * as kdTreeInserted from './kd-tree-inserted.js';
import { dist, nearestByScan } from './common.js';

export const algorithms = [bruteForce, kdTree, kdTreeInserted];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'kd-tree'];
export const options = {
  startMark: true,
  maxPoints: 150,
  hint: 'Point 0 (ringed) is the query; every other point is data. Click to add points, drag to move them (drag point 0 to move the query), shift-click to delete. Grey lines are the tree\'s splits; the circle is the best distance so far.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'only the query', input: [{ x: 100, y: 100 }] },
  { name: 'one data point', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'repeated points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }, { x: 300, y: 200 }, { x: 300, y: 200 }] },
  { name: 'data point on the query', input: [{ x: 100, y: 100 }, { x: 400, y: 300 }, { x: 100, y: 100 }] },
];

/** The answer must be a data point at the smallest distance from the query (ties allowed). */
export function validate(points, res) {
  if (points.length < 2) return res.nearest === -1 ? null : 'there are no data points, so the answer should be none';
  const want = nearestByScan(points);
  if (!(res.nearest >= 1 && res.nearest < points.length)) return 'the answer must be one of the data points 1 to n − 1';
  if (dist(points[0], points[res.nearest]) > dist(points[0], points[want]) + 1e-9) return `point ${res.nearest} is not the nearest; point ${want} is closer`;
  return null;
}

export function check(points, res) {
  return validate(points, res) ? { ok: false, text: 'Not the nearest' } : { ok: true, text: 'Nearest found' };
}

export function resultsNote(points) {
  const n = Math.max(0, points.length - 1);
  return n > 1 ? `${n} data points. For comparison, log₂ n ≈ ${Math.log2(n).toFixed(1)}. Build steps are comparisons made while building the tree, before any query.` : null;
}
