// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeRun, fmt } from './functions.js';

export const meta = { id: 'newton', name: "Newton's method" };

export const pseudocode = [
  'p ← the starting point',
  'repeat up to the step limit:',
  '    g ← ∇f(p);  H ← the matrix of second derivatives at p',
  '    if |g| is tiny: stop (a stationary point: minimum, maximum or saddle)',
  '    solve H·d = −g;  if H cannot be inverted: stop',
  '    p ← p + d   (jump to the stationary point of the local quadratic model)',
  'return p',
];

/** Fit a quadratic at the current point and jump to its stationary point. */
export function solve(input) {
  const r = makeRun(input);
  let x = Number(input.x0) || 0;
  let y = Number(input.y0) || 0;
  let fx = r.f(x, y);
  r.visit(x, y, fx);
  r.push({ line: 1, point: [x, y], note: `Start at (${fmt(x)}, ${fmt(y)}), f = ${fmt(fx)}.` });
  let reason = `Stopped after ${r.steps} steps.`;
  for (let k = 0; k < r.steps; k++) {
    const [gx, gy] = r.grad(x, y);
    const [[a, b], [c, d]] = r.F.hess(x, y);
    if (!(gx * gx + gy * gy > 1e-20)) {
      reason = 'The gradient is (almost) zero: a stationary point.';
      r.push({ line: 4, point: [x, y], note: reason });
      break;
    }
    const det = a * d - b * c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) {
      reason = 'The second-derivative matrix is singular here, so the Newton step is undefined.';
      r.push({ line: 5, point: [x, y], note: reason });
      break;
    }
    const dx = (-d * gx + b * gy) / det;
    const dy = (c * gx - a * gy) / det;
    r.stats.iterations++;
    x += dx;
    y += dy;
    fx = r.f(x, y);
    r.visit(x, y, fx);
    r.push({ line: 6, point: [x, y], arrow: [dx, dy], vars: { f: fmt(fx) }, note: `${det > 0 && a > 0 ? 'The local model is a bowl' : 'The local model is not a bowl (it curves down in some direction)'}; jump by (${fmt(dx)}, ${fmt(dy)}). f is now ${fmt(fx)}.` });
    if (!Number.isFinite(fx) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) {
      reason = 'The iterates ran away.';
      break;
    }
  }
  const [hx, hy] = r.F.hess(x, y);
  const kind = hx[0] > 0 && hx[0] * hy[1] - hx[1] * hy[0] > 0 ? 'a minimum' : hx[0] < 0 && hx[0] * hy[1] - hx[1] * hy[0] > 0 ? 'a maximum' : 'not a minimum (a saddle or flat spot)';
  return r.result(x, y, 7, `${reason} Ended at (${fmt(x)}, ${fmt(y)}) with f = ${fmt(fx)}; the curvature there says it is ${kind}.`);
}
