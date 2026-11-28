// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The TSP problem's code: its algorithms (in display order), input kind,
// example inputs and checks. The draft page's installer adds new algorithms
// to the list below.
import * as nearestNeighbour from './nearest-neighbour.js';
import * as nearestInsertion from './nearest-insertion.js';
import * as mstDoubleTree from './mst-double-tree.js';
import * as twoOpt from './two-opt.js';
import * as heldKarp from './held-karp.js';
import { distanceMatrix, tourLength, isValidTour } from './geometry.js';
import * as bruteForce from './brute-force.js';

export const algorithms = [nearestNeighbour, nearestInsertion, mstDoubleTree, twoOpt, heldKarp, bruteForce];

export { presets } from './presets.js';
export { resultsTable } from './results.js';
export { codeTemplate, codeNotes } from './template.js';

export const kind = 'points';
export const defaults = ['nearest-neighbour', 'two-opt'];
export const options = {
  startMark: true,
  hint: 'Click empty space to add a point. Drag a point to move it. Shift-click or right-click a point to delete it. City 0 is the start.',
};

/** Structural check of one answer: null if it is a valid tour with the right length. */
export function validate(points, res) {
  if (!isValidTour(res.tour ?? [], points.length)) return 'tour must list every point index exactly once';
  const actual = tourLength(res.tour, distanceMatrix(points));
  if (Math.abs(actual - res.length) > 1e-6) return `reported length ${res.length} but the tour measures ${actual.toFixed(3)}`;
  return null;
}

/** Quality against the optimum, for small inputs. */
export function compare(points, res, mod) {
  const n = points.length;
  if (n < 3 || n > 12) return null;
  const opt = heldKarp.solve(points).length;
  const gap = ((res.length - opt) / opt) * 100;
  if (mod?.meta?.exact && gap > 1e-6) return { status: 'fail', detail: `${gap.toFixed(1)}% above optimum, but meta.exact is true` };
  return { status: 'pass', detail: `${gap.toFixed(1)}% above optimum` };
}
