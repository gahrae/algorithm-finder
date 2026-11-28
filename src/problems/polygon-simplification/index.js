// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The polygon simplification problem's code: algorithms (display order),
// input kind, example inputs and checks. The input is a list of points taken
// in order as a closed polygon.
import * as rdp from './rdp.js';
import * as visvalingam from './visvalingam.js';
import * as nthPoint from './nth-point.js';
import * as radialDistance from './radial-distance.js';
import { measure, TOLERANCE } from './common.js';

export const algorithms = [rdp, visvalingam, nthPoint, radialDistance];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['rdp', 'visvalingam'];
export const options = {
  startMark: false,
  hint: `The points are joined in order to make a closed polygon, and the last point joins back to the first. Click empty space to add a point at the end, drag to move, shift-click or right-click to delete. Ramer–Douglas–Peucker and radial distance use a tolerance of ε = ${TOLERANCE} units; Visvalingam–Whyatt and every-k-th keep about as many points as Ramer–Douglas–Peucker, so their errors can be compared. Green points are kept.`,
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'triangle', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'all the same point', input: [{ x: 200, y: 200 }, { x: 200, y: 200 }, { x: 200, y: 200 }, { x: 200, y: 200 }] },
  { name: 'all on one line', input: Array.from({ length: 8 }, (_, i) => ({ x: 100 + 40 * i, y: 100 + 20 * i })) },
];

/** null if `kept` is an increasing list of input indices and the reported error is right. */
export function validate(pts, res) {
  const kept = res.kept;
  if (!Array.isArray(kept)) return 'no kept points returned';
  if (pts.length && !kept.length) return 'kept no points';
  for (let i = 0; i < kept.length; i++) {
    if (!Number.isInteger(kept[i]) || kept[i] < 0 || kept[i] >= pts.length) return `kept index ${kept[i]} is not a point`;
    if (i && kept[i] <= kept[i - 1]) return 'kept points must stay in their original order';
  }
  const { maxError } = measure(pts, kept);
  if (Math.abs(maxError - res.maxError) > 1e-9) return `reported max error ${res.maxError} but it measures ${maxError}`;
  if (res.summary?.['Points kept'] !== kept.length) return 'summary point count is wrong';
  return null;
}

export function check(pts, res) {
  if (validate(pts, res)) return { ok: false, text: 'Invalid' };
  return { ok: true, text: res.maxError <= TOLERANCE + 1e-9 ? `Within ε = ${TOLERANCE}` : `Valid, but over ε = ${TOLERANCE}` };
}

export function resultsNote(pts) {
  return pts.length ? `${pts.length} points. Max error is the largest distance from a dropped point to the edge that replaced it.` : null;
}
