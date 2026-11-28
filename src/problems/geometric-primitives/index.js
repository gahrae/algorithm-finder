// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The robust geometric primitives page's code: algorithms (display order),
// input kind, example inputs and checks. Point 0 is classified against the
// directed line from point 1 to point 2; other points are ignored.
import * as floatNaive from './float-naive.js';
import * as epsilon from './epsilon.js';
import * as exact from './exact.js';
import * as filtered from './filtered.js';
import { exactSign } from './predicates.js';

export const algorithms = [floatNaive, epsilon, exact, filtered];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['float-naive', 'exact'];
export const options = {
  startMark: true,
  hint: 'Point 0 (p, marked) is tested against the line from point 1 (q) to point 2 (r); other points are ignored. Dragged points snap to whole numbers, which are easy cases: load a preset to see rounding go wrong. The table under each drawing shows the answers for p nudged by tiny amounts.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 200, y: 200 }] },
  { name: 'q and r the same', input: [{ x: 100, y: 100 }, { x: 200, y: 200 }, { x: 200, y: 200 }] },
  { name: 'all three the same', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 100 }] },
  { name: 'p equals q', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'zero coordinates', input: [{ x: 0, y: 0 }, { x: 0, y: 400 }, { x: 600, y: 0 }] },
  { name: 'tiny coordinates', input: [{ x: 1e-300, y: 2e-300 }, { x: 0, y: 0 }, { x: 3e-300, y: 6e-300 }] },
  { name: 'extra points ignored', input: [{ x: 250, y: 120 }, { x: 100, y: 300 }, { x: 500, y: 200 }, { x: 10, y: 10 }] },
];

/** Structural check only: a sign of −1, 0 or +1 (or none without three points). Whether it is right is shown by check(). */
export function validate(points, res) {
  if (points.length < 3) return res.sign === null ? null : 'there is no line to test against';
  return [-1, 0, 1].includes(res.sign) ? null : `sign ${res.sign} is not −1, 0 or +1`;
}

export function check(points, res) {
  if (points.length < 3) return null;
  const truth = exactSign(points[0], points[1], points[2]);
  return res.sign === truth ? { ok: true, text: 'Matches the exact answer' } : { ok: false, text: 'Wrong answer' };
}

export function resultsNote(points) {
  return points.length >= 3 ? 'Wrong in sign map: how many of the 256 nearby positions of p get a different answer from exact arithmetic.' : null;
}
