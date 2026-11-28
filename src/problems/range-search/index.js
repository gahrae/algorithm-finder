// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The range search page's code: algorithms (display order), input kind,
// example inputs and checks. Points 0 and 1 are opposite corners of the
// query rectangle; every other point is data.
import * as bruteForce from './brute-force.js';
import * as grid from './grid.js';
import * as kdTree from './kd-tree.js';
import * as xSorted from './x-sorted.js';
import { queryRect, inside, dataIds } from './common.js';

export const algorithms = [bruteForce, grid, kdTree, xSorted];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'kd-tree'];
export const options = {
  startMark: false,
  hint: 'Points 0 and 1 (labelled c0 and c1) are opposite corners of the query rectangle; drag them to move it. Every other point is data. Points on the rectangle edge count as inside. Click to add a point, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'one corner only', input: [{ x: 100, y: 100 }] },
  { name: 'rectangle, no data', input: [{ x: 100, y: 100 }, { x: 200, y: 200 }] },
  { name: 'zero-width rectangle', input: [{ x: 100, y: 100 }, { x: 100, y: 300 }, { x: 100, y: 200 }, { x: 101, y: 200 }] },
  { name: 'points on the edges', input: [{ x: 100, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 150 }, { x: 300, y: 300 }, { x: 200, y: 100 }, { x: 301, y: 200 }] },
  { name: 'duplicates', input: [{ x: 300, y: 300 }, { x: 100, y: 100 }, { x: 200, y: 200 }, { x: 200, y: 200 }, { x: 200, y: 200 }] },
  { name: 'rectangle away from all data', input: [{ x: 500, y: 300 }, { x: 590, y: 390 }, { x: 10, y: 10 }, { x: 50, y: 40 }, { x: 30, y: 60 }] },
];

/** null if res.found is exactly the data points inside the rectangle, in increasing order. */
export function validate(points, res) {
  const r = queryRect(points);
  const want = r ? dataIds(points).filter((i) => inside(points[i], r)) : [];
  const got = res.found ?? [];
  if (got.length !== want.length || got.some((v, k) => v !== want[k])) return `reported ${got.length} points but ${want.length} are inside`;
  return null;
}

export function check(points, res) {
  const bad = validate(points, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'All points found' };
}

export function resultsNote(points) {
  const n = Math.max(0, points.length - 2);
  return n ? `${n} data points. Setup steps are paid once and reused by every later query.` : null;
}
