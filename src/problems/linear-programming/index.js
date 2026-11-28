// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The linear programming problem's code (two variables): algorithms
// (display order), input kind, example inputs, checks and a problem-local
// view that draws the feasible region.
import * as vertexEnumeration from './vertex-enumeration.js';
import * as simplex from './simplex.js';
import * as simplexBland from './simplex-bland.js';
import { halfPlanes, feasible, value, round } from './lp.js';
import { createLpView } from './view.js';

export const algorithms = [vertexEnumeration, simplex, simplexBland];

export { presets } from './presets.js';

export const kind = 'grid';
export const defaults = ['vertex-enumeration', 'simplex'];
export const view = createLpView;

export const options = {
  fields: [
    { key: 'c', label: 'Maximise c1·x + c2·y: c1, c2', type: 'numbers', width: '10em' },
    { key: 'matrix', label: 'Constraints a·x + b·y ≤ r, one "a b r" per line (x, y ≥ 0 always)', type: 'matrix', rows: 5 },
  ],
  validate({ c, matrix }) {
    if (c.length !== 2) return 'The objective needs exactly two numbers, c1 and c2.';
    if (matrix.length > 20) return 'At most 20 constraints.';
    if (matrix.some((r) => r.length !== 3)) return 'Each constraint line needs three numbers: a b r.';
    if (matrix.some(([a, b]) => a === 0 && b === 0)) return 'A constraint needs a or b to be non-zero.';
    return null;
  },
  hint: 'Each line a b r means a·x + b·y ≤ r. Write ≥ constraints by flipping every sign. The shaded area is the feasible region; the green arrow points where the objective grows.',
};

export const edgeCases = () => [
  { name: 'no constraints, objective pointing back', input: { c: [-1, -1], matrix: [] } },
  { name: 'no constraints, unbounded', input: { c: [1, 0], matrix: [] } },
  { name: 'zero objective', input: { c: [0, 0], matrix: [[1, 1, 5]] } },
  { name: 'a single point', input: { c: [1, 1], matrix: [[1, 1, 0]] } },
];

/** Reference: the best value over all feasible crossing points, or a status. */
export function reference(input) {
  return vertexEnumeration.solve(input);
}

/** Status must match the reference; an optimal point must be feasible and reach the optimal value. */
export function validate(input, res) {
  const ref = reference(input);
  if (res.status !== ref.status) return `reported ${res.status}, but the problem is ${ref.status}`;
  if (res.status !== 'optimal') return null;
  if (!res.point || !feasible(halfPlanes(input), res.point, 1e-6)) return 'the reported point breaks a constraint';
  const v = value(input.c, res.point);
  if (Math.abs(v - ref.value) > 1e-6 * Math.max(1, Math.abs(ref.value))) return `value ${round(v)}, but the optimum is ${round(ref.value)}`;
  return null;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Wrong' };
  return { ok: true, text: res.status === 'optimal' ? 'Optimal' : `Correctly ${res.status}` };
}

export function resultsNote(input) {
  const m = input.matrix.length;
  const lines = m + 2;
  return `${m} constraints plus x ≥ 0 and y ≥ 0: ${lines} lines, so up to ${(lines * (lines - 1)) / 2} crossing points to check.`;
}
