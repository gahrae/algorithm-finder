// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The optimization problem's code: algorithms (display order), input kind,
// example inputs and checks. The drawing (shaded function and the path of
// points visited) is in view.js.
import * as gradientDescent from './gradient-descent.js';
import * as newton from './newton.js';
import * as nelderMead from './nelder-mead.js';
import * as coordinateGolden from './coordinate-golden.js';
import { FUNCTIONS, fnOf, MAX_STEPS } from './functions.js';

export const algorithms = [gradientDescent, newton, nelderMead, coordinateGolden];

export { presets } from './presets.js';
export { createOptimizationView as view } from './view.js';

export const kind = 'number';
export const defaults = ['gradient-descent', 'nelder-mead'];

export const options = {
  params: [
    { key: 'fn', label: 'Function', type: 'select', options: Object.entries(FUNCTIONS).map(([value, F]) => ({ value, label: F.label })) },
    { key: 'x0', label: 'Start x', type: 'number', min: -10, max: 10 },
    { key: 'y0', label: 'Start y', type: 'number', min: -10, max: 10 },
    { key: 'steps', label: 'Step limit', type: 'number', min: 0, max: MAX_STEPS },
  ],
  hint: 'Pick a function and a starting point. Darker shading means a lower value; the line is the path each method takes, ending at the red dot. Crosses mark the true minima.',
};

export const edgeCases = () => [
  { name: 'no steps allowed', input: { fn: 'rosenbrock', x0: -1.2, y0: 1, steps: 0 } },
  { name: 'start at the minimum', input: { fn: 'bowl', x0: 0, y0: 0, steps: 50 } },
  { name: 'start at the kink', input: { fn: 'kink', x0: 0.5, y0: 0.5, steps: 20 } },
  { name: 'start at the Himmelblau maximum', input: { fn: 'himmelblau', x0: -0.270845, y0: -0.923039, steps: 50 } },
  { name: 'one step', input: { fn: 'valley', x0: 1, y0: 1, steps: 1 } },
];

/** Valid answer: a finite point, with f reported correctly. */
export function validate(input, res) {
  if (!Number.isFinite(res.x) || !Number.isFinite(res.y)) return 'the answer must be a finite point';
  const want = fnOf(input).f(res.x, res.y);
  if (!(Math.abs(want - res.f) <= 1e-9 * (1 + Math.abs(want)))) return `reported f = ${res.f} but f(x, y) = ${want}`;
  return null;
}

/** How close the answer is to a true minimum. */
export function nearestMinimum(input, res) {
  const F = fnOf(input);
  let best = null;
  for (const [mx, my] of F.minima) {
    const d = Math.hypot(res.x - mx, res.y - my);
    if (!best || d < best.d) best = { d, at: [mx, my] };
  }
  return best;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Invalid' };
  const near = nearestMinimum(input, res);
  if (near.d < 1e-3) return { ok: true, text: `At the minimum (${near.at.join(', ')})` };
  return { ok: false, text: `${near.d < 0.1 ? 'Close to' : 'Not at'} a minimum (distance ${near.d.toPrecision(2)})` };
}

export function resultsNote(input) {
  const F = fnOf(input);
  return `${F.label}. Minimum value 0 at ${F.minima.map((m) => `(${m.join(', ')})`).join(', ')}. Gradient methods also use derivatives: one gradient costs about as much as one or two function evaluations here.`;
}
