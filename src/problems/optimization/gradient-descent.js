// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeRun, fmt } from './functions.js';

export const meta = { id: 'gradient-descent', name: 'Gradient descent (backtracking line search)' };

export const pseudocode = [
  'p ← the starting point',
  'repeat up to the step limit:',
  '    g ← ∇f(p);  if |g| is tiny: stop (a stationary point)',
  '    t ← 1;  while f(p − t·g) > f(p) − ½·t·|g|²: t ← t / 2   (backtracking)',
  '    p ← p − t·g',
  'return p',
];

/** Walk downhill along the negative gradient, halving the step until it gives enough decrease. */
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
    const g2 = gx * gx + gy * gy;
    if (!(g2 > 1e-16)) {
      reason = 'The gradient is (almost) zero: a stationary point.';
      r.push({ line: 3, point: [x, y], note: reason });
      break;
    }
    let t = 1;
    let nx = x - t * gx;
    let ny = y - t * gy;
    let nf = r.f(nx, ny);
    let halvings = 0;
    while (nf > fx - 0.5 * t * g2 && halvings < 60) {
      t /= 2;
      halvings++;
      nx = x - t * gx;
      ny = y - t * gy;
      nf = r.f(nx, ny);
    }
    if (halvings >= 60) {
      reason = 'No step size gives a decrease: stuck.';
      break;
    }
    r.stats.iterations++;
    const gain = fx - nf;
    x = nx;
    y = ny;
    fx = nf;
    r.visit(x, y, fx);
    if (k < 300 || k % 10 === 0) r.push({ line: 5, point: [x, y], arrow: [-gx * t, -gy * t], vars: { step: fmt(t), f: fmt(fx) }, note: `Gradient (${fmt(gx)}, ${fmt(gy)}); step size ${fmt(t)} after ${halvings} halving${halvings === 1 ? '' : 's'}. f drops to ${fmt(fx)}.` });
    if (gain < 1e-14 * Math.max(1, Math.abs(fx))) {
      reason = 'f stopped decreasing.';
      break;
    }
  }
  return r.result(x, y, 6, `${reason} Ended at (${fmt(x)}, ${fmt(y)}) with f = ${fmt(fx)}.`);
}
