// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeRun, fmt } from './functions.js';

export const meta = { id: 'coordinate-golden', name: 'Coordinate search with golden-section line search' };

const PHI = (1 + Math.sqrt(5)) / 2;
const INV = 1 / PHI;

export const pseudocode = [
  'p ← the starting point',
  'repeat up to the step limit:',
  '    for each axis (x, then y):',
  '        bracket: step along the axis, growing each step by φ ≈ 1.618, until f goes up again',
  '        golden-section search: keep two inside points at the golden ratio, drop the worse end, until the bracket is tiny',
  '        move p to the best point found on that line',
  '    if f barely changed this round: stop',
  'return p',
];

/** Minimise along x, then along y, again and again; each line search is a golden-section search. */
export function solve(input) {
  const r = makeRun(input);
  let x = Number(input.x0) || 0;
  let y = Number(input.y0) || 0;
  let fx = r.f(x, y);
  r.visit(x, y, fx);
  r.push({ line: 1, point: [x, y], note: `Start at (${fmt(x)}, ${fmt(y)}), f = ${fmt(fx)}.` });

  // Minimise g(s) = f(p + s·axis) over s; returns [s, g(s)].
  function lineSearch(g, g0) {
    let h = 0.1;
    let a = 0;
    let fa = g0;
    let b = h;
    let fb = g(b);
    if (fb > fa) {
      h = -h;
      b = h;
      fb = g(b);
      if (fb > fa) return golden(g, -0.1, 0.1);
    }
    let c = b + PHI * (b - a);
    let fc = g(c);
    let guard = 0;
    while (fc < fb && guard++ < 80) {
      a = b;
      fa = fb;
      b = c;
      fb = fc;
      c = b + PHI * (b - a);
      fc = g(c);
    }
    return golden(g, Math.min(a, c), Math.max(a, c));
  }

  function golden(g, lo, hi) {
    let c = hi - INV * (hi - lo);
    let d = lo + INV * (hi - lo);
    let fc = g(c);
    let fd = g(d);
    while (hi - lo > 1e-9 * (1 + Math.abs(c) + Math.abs(d))) {
      if (fc < fd) {
        hi = d;
        d = c;
        fd = fc;
        c = hi - INV * (hi - lo);
        fc = g(c);
      } else {
        lo = c;
        c = d;
        fc = fd;
        d = lo + INV * (hi - lo);
        fd = g(d);
      }
    }
    return fc < fd ? [c, fc] : [d, fd];
  }

  let reason = `Stopped after ${r.steps} rounds.`;
  for (let k = 0; k < r.steps; k++) {
    r.stats.iterations++;
    const before = fx;
    for (const axis of ['x', 'y']) {
      const g = axis === 'x' ? (s) => r.f(x + s, y) : (s) => r.f(x, y + s);
      const evals = r.stats.fevals;
      const [s, gs] = lineSearch(g, fx);
      if (gs < fx) {
        if (axis === 'x') x += s;
        else y += s;
        fx = gs;
      }
      r.visit(x, y, fx);
      if (k < 300 || k % 10 === 0) r.push({ line: 6, point: [x, y], axis, vars: { axis, f: fmt(fx) }, note: `Along ${axis}: moved by ${fmt(gs < before || s ? s : 0)} using ${r.stats.fevals - evals} evaluations. f = ${fmt(fx)}.` });
    }
    if (before - fx <= 1e-12 * (1 + Math.abs(fx))) {
      reason = 'A full round along both axes barely changed f.';
      break;
    }
  }
  return r.result(x, y, 8, `${reason} Ended at (${fmt(x)}, ${fmt(y)}) with f = ${fmt(fx)}.`);
}
