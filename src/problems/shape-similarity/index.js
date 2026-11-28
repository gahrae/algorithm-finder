// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The shape similarity problem's code: algorithms (display order), input
// kind, example inputs and checks. The input is one list of points: the
// first half (rounded up) is curve A, the rest is curve B.
import * as hausdorffBrute from './hausdorff-brute.js';
import * as hausdorffEarlyBreak from './hausdorff-early-break.js';
import * as discreteFrechet from './discrete-frechet.js';
import * as dtw from './dtw.js';
import { splitCurves, dist, directedHausdorff, couplingProblem } from './curves.js';

export const algorithms = [hausdorffBrute, hausdorffEarlyBreak, discreteFrechet, dtw];

export { presets } from './presets.js';
export { view } from './curves.js';

export const kind = 'points';
export const defaults = ['hausdorff-brute', 'discrete-frechet'];
export const options = {
  startMark: false,
  maxPoints: 300,
  hint: 'The points are read in order: the first half (rounded up) is curve A (blue), the rest is curve B (green). A new point joins the end of the list, so the split moves by one with each click. Drag a point to move it; shift-click or right-click deletes it.',
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'one point (curve B empty)', input: [{ x: 100, y: 100 }] },
  { name: 'one point each', input: [{ x: 100, y: 100 }, { x: 200, y: 140 }] },
  { name: 'identical curves', input: [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 100, y: 100 }, { x: 200, y: 100 }] },
  { name: 'all points in one place', input: [{ x: 50, y: 50 }, { x: 50, y: 50 }, { x: 50, y: 50 }, { x: 50, y: 50 }, { x: 50, y: 50 }] },
];

const near = (a, b) => Math.abs(a - b) < 1e-6;

export function validate(points, res) {
  const { A, B, ia, ib } = splitCurves(points);
  const empty = !A.length || !B.length;
  const isA = new Set(ia);
  const isB = new Set(ib);
  if ('distance' in res && res.pair !== undefined) {
    // Hausdorff
    if (empty) return res.distance === null ? null : 'distance must be null when a curve is empty';
    const want = Math.max(directedHausdorff(A, B), directedHausdorff(B, A));
    if (!near(res.distance, want)) return `distance ${res.distance} but the Hausdorff distance is ${want}`;
    const [i, j] = res.pair ?? [];
    if (!isA.has(i) || !isB.has(j) || !near(dist(points[i], points[j]), res.distance)) return 'pair must be a point of A and a point of B at the reported distance';
    return null;
  }
  const value = 'distance' in res ? res.distance : res.cost;
  if (empty) return value === null ? null : 'result must be null when a curve is empty';
  const local = (res.coupling ?? []).map(([g, h]) => [ia.indexOf(g), ib.indexOf(h)]);
  if (local.some(([i, j]) => i < 0 || j < 0)) return 'every link must join a point of A to a point of B';
  const bad = couplingProblem(local, A.length, B.length);
  if (bad) return bad;
  const lengths = local.map(([i, j]) => dist(A[i], B[j]));
  if ('distance' in res) {
    if (!near(Math.max(...lengths), res.distance)) return 'distance must equal the longest link of the coupling';
  } else if (!near(lengths.reduce((t, x) => t + x, 0), res.cost)) return 'cost must equal the total length of the links';
  return null;
}

export function check(points, res) {
  return validate(points, res) ? { ok: false, text: 'Invalid' } : { ok: true, text: 'Checked' };
}

export function resultsNote(points) {
  const { A, B } = splitCurves(points);
  return `Curve A has ${A.length} points, curve B has ${B.length}. Hausdorff and Fréchet values are distances in drawing units; time warping adds up every link, so its total is not on the same scale.`;
}
