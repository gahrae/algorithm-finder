// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Test functions of two variables for the optimization page, with exact
// gradients and Hessians, the area to draw, and the known minima. Also the
// shared bookkeeping every algorithm uses: counted evaluations and the trace.
import { createTrace } from '../../lib/trace.js';

export const FUNCTIONS = {
  bowl: {
    label: 'Round bowl: x² + y²',
    f: (x, y) => x * x + y * y,
    grad: (x, y) => [2 * x, 2 * y],
    hess: () => [[2, 0], [0, 2]],
    box: [-3, 3, -2, 2],
    minima: [[0, 0]],
  },
  valley: {
    label: 'Narrow bowl: x² + 25y²',
    f: (x, y) => x * x + 25 * y * y,
    grad: (x, y) => [2 * x, 50 * y],
    hess: () => [[2, 0], [0, 50]],
    box: [-3, 3, -2, 2],
    minima: [[0, 0]],
  },
  rosenbrock: {
    label: 'Rosenbrock: (1 − x)² + 100(y − x²)²',
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    grad: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    hess: (x, y) => [[2 - 400 * (y - x * x) + 800 * x * x, -400 * x], [-400 * x, 200]],
    box: [-2, 2, -1, 3],
    minima: [[1, 1]],
  },
  himmelblau: {
    label: 'Himmelblau: (x² + y − 11)² + (x + y² − 7)²',
    f: (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2,
    grad: (x, y) => [4 * x * (x * x + y - 11) + 2 * (x + y * y - 7), 2 * (x * x + y - 11) + 4 * y * (x + y * y - 7)],
    hess: (x, y) => [[12 * x * x + 4 * y - 42, 4 * x + 4 * y], [4 * x + 4 * y, 12 * y * y + 4 * x - 26]],
    box: [-5, 5, -5, 5],
    minima: [[3, 2], [-2.805118, 3.131312], [-3.77931, -3.283186], [3.584428, -1.848126]],
  },
  kink: {
    label: 'Sharp diagonal valley: |x − y| + 0.2·|x + y − 1|',
    f: (x, y) => Math.abs(x - y) + 0.2 * Math.abs(x + y - 1),
    grad: (x, y) => [Math.sign(x - y) + 0.2 * Math.sign(x + y - 1), -Math.sign(x - y) + 0.2 * Math.sign(x + y - 1)],
    hess: () => [[0, 0], [0, 0]],
    box: [-3, 3, -2, 2],
    minima: [[0.5, 0.5]],
  },
};

export const fnOf = (input) => FUNCTIONS[input.fn] ?? FUNCTIONS.bowl;

export const MAX_STEPS = 2000;

/**
 * Bookkeeping shared by all the algorithms: counts evaluations and records
 * the path of points the method has stood on.
 */
export function makeRun(input) {
  const F = fnOf(input);
  const stats = { fevals: 0, gevals: 0, iterations: 0 };
  const path = [];
  const trace = createTrace(1500);
  const steps = Math.max(0, Math.min(MAX_STEPS, Math.floor(Number(input.steps) || 0)));
  return {
    F,
    stats,
    path,
    trace,
    steps,
    f(x, y) {
      stats.fevals++;
      return F.f(x, y);
    },
    grad(x, y) {
      stats.gevals++;
      return F.grad(x, y);
    },
    visit(x, y, fx) {
      path.push([x, y, fx]);
    },
    push(step) {
      trace.push({ path, upto: path.length, vars: { iteration: stats.iterations, 'f evals': stats.fevals, ...step.vars }, ...withoutVars(step) });
    },
    result(x, y, line, note, extra = {}) {
      const fx = F.f(x, y);
      return {
        x,
        y,
        f: fx,
        summary: { 'f(x, y)': round(fx), x: coord(x), y: coord(y), Iterations: stats.iterations, 'Function evaluations': stats.fevals, 'Gradient evaluations': stats.gevals },
        stats,
        trace: trace.finish({ path, upto: path.length, point: [x, y], line, note, vars: { iteration: stats.iterations, 'f evals': stats.fevals, f: round(fx) }, ...extra }),
      };
    },
  };
}

/** A coordinate for the results table: 4 decimals, and no "-0". */
const coord = (v) => (Math.abs(v) < 5e-5 ? 0 : round(v, 4));

const withoutVars = ({ vars, ...rest }) => rest;

export function round(v, d = 6) {
  if (!Number.isFinite(v)) return v;
  if (v !== 0 && Math.abs(v) < 10 ** -d) return Number(v.toExponential(2));
  return Math.round(v * 10 ** d) / 10 ** d;
}

export const fmt = (v) => String(round(v, 4));
