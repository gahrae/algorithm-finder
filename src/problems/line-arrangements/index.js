// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The line arrangements problem's code: algorithms (display order), input
// kind, example inputs and checks. Points are read in pairs: points 0 and 1
// define the first line, 2 and 3 the second, and so on.
import * as bruteForce from './brute-force.js';
import * as incremental from './incremental.js';
import * as faceSplitting from './face-splitting.js';
import { reference, simpleCounts, parseLines } from './lines.js';
export { createLinesView as view } from './view.js';

export const algorithms = [bruteForce, incremental, faceSplitting];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'incremental'];
export const options = {
  startMark: false,
  maxPoints: 80,
  hint: 'Points are read in pairs: points 1 and 2 give line L1, points 3 and 4 give L2, and so on. An unpaired last point is ignored. Click to add a point, drag to move one, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'one point (no line)', input: [{ x: 100, y: 100 }] },
  { name: 'one line', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'a pair of equal points', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 50, y: 50 }, { x: 500, y: 300 }] },
  { name: 'the same line twice', input: [{ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 200, y: 200 }, { x: 300, y: 300 }] },
  { name: 'two parallel lines', input: [{ x: 50, y: 100 }, { x: 500, y: 100 }, { x: 50, y: 300 }, { x: 500, y: 300 }] },
  { name: 'nearly parallel lines', input: [{ x: 10, y: 100 }, { x: 590, y: 101 }, { x: 10, y: 102 }, { x: 590, y: 102 }] },
];

/** The counts must match the exact count from all pairs, and satisfy V − E + F = 1. */
export function validate(points, res) {
  const want = reference(points);
  if (res.vertices - res.edges + res.faces !== 1) return `V − E + F should be 1 but is ${res.vertices - res.edges + res.faces}`;
  for (const k of ['vertices', 'edges', 'faces']) if (res[k] !== want[k]) return `${k}: got ${res[k]}, expected ${want[k]}`;
  return null;
}

export function check(points, res) {
  if (validate(points, res)) return { ok: false, text: 'Wrong counts' };
  const ref = reference(points);
  const s = simpleCounts(ref.n);
  if (ref.vertices === s.vertices) return { ok: true, text: 'Correct; simple arrangement' };
  return { ok: true, text: `Correct; not simple (${s.vertices - ref.vertices} fewer vertices than n(n−1)/2)` };
}

export function resultsNote(points) {
  const { lines, skipped } = parseLines(points);
  const n = lines.length;
  const s = simpleCounts(n);
  const ref = reference(points);
  const parts = [`${n} line${n === 1 ? '' : 's'}.`];
  if (skipped.length) parts.push(`Skipped: ${skipped.map((x) => `L${x.k + 1} (${x.why})`).join(', ')}.`);
  parts.push(`In general position, ${n} lines give ${s.vertices} vertices, ${s.edges} edges and ${s.faces} faces.`);
  if (ref.multi) parts.push(`Here ${ref.multi} vertex${ref.multi === 1 ? ' has' : 'es have'} three or more lines through it.`);
  return parts.join(' ');
}
