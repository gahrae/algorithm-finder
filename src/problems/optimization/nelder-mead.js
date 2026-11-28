// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeRun, fmt } from './functions.js';

export const meta = { id: 'nelder-mead', name: 'Nelder–Mead (downhill simplex)' };

export const pseudocode = [
  'start with a triangle: the starting point and two points 0.5 away along x and y',
  'repeat up to the step limit:',
  '    sort the corners so that best ≤ middle ≤ worst;  c ← midpoint of best and middle',
  '    reflect: r ← c + (c − worst);  if f(best) ≤ f(r) < f(middle): replace worst by r',
  '    else if f(r) < f(best): expand e ← c + 2(c − worst); keep the better of e and r',
  '    else contract toward c; if that is no better than worst: shrink everything toward best',
  '    stop when the triangle and its f values are tiny',
  'return the best corner',
];

/** Move a triangle downhill by reflecting, expanding, contracting and shrinking it. Uses no derivatives. */
export function solve(input) {
  const r = makeRun(input);
  const x0 = Number(input.x0) || 0;
  const y0 = Number(input.y0) || 0;
  let S = [[x0, y0], [x0 + 0.5, y0], [x0, y0 + 0.5]].map(([x, y]) => [x, y, r.f(x, y)]);
  const sort = () => S.sort((p, q) => p[2] - q[2]);
  sort();
  r.visit(S[0][0], S[0][1], S[0][2]);
  const tri = () => S.map((p) => [p[0], p[1]]);
  r.push({ line: 1, point: [S[0][0], S[0][1]], simplex: tri(), note: `Start with a triangle around (${fmt(x0)}, ${fmt(y0)}).` });
  let reason = `Stopped after ${r.steps} steps.`;
  for (let k = 0; k < r.steps; k++) {
    sort();
    const [b, m, w] = S;
    const size = Math.max(Math.hypot(m[0] - b[0], m[1] - b[1]), Math.hypot(w[0] - b[0], w[1] - b[1]));
    if (w[2] - b[2] <= 1e-12 * (1 + Math.abs(b[2])) && size < 1e-8) {
      reason = 'The triangle has shrunk to a point.';
      r.push({ line: 7, point: [b[0], b[1]], simplex: tri(), note: reason });
      break;
    }
    r.stats.iterations++;
    const c = [(b[0] + m[0]) / 2, (b[1] + m[1]) / 2];
    const at = (t) => {
      const x = c[0] + t * (c[0] - w[0]);
      const y = c[1] + t * (c[1] - w[1]);
      return [x, y, r.f(x, y)];
    };
    const rp = at(1);
    let move;
    let line;
    if (rp[2] < b[2]) {
      const ep = at(2);
      S[2] = ep[2] < rp[2] ? ep : rp;
      move = ep[2] < rp[2] ? 'expand' : 'reflect';
      line = 5;
    } else if (rp[2] < m[2]) {
      S[2] = rp;
      move = 'reflect';
      line = 4;
    } else {
      const cp = rp[2] < w[2] ? at(0.5) : at(-0.5);
      if (cp[2] < Math.min(rp[2], w[2])) {
        S[2] = cp;
        move = 'contract';
      } else {
        S = [b, ...[m, w].map((p) => {
          const x = b[0] + 0.5 * (p[0] - b[0]);
          const y = b[1] + 0.5 * (p[1] - b[1]);
          return [x, y, r.f(x, y)];
        })];
        move = 'shrink';
      }
      line = 6;
    }
    sort();
    r.visit(S[0][0], S[0][1], S[0][2]);
    if (k < 400 || k % 10 === 0) r.push({ line, point: [S[0][0], S[0][1]], simplex: tri(), vars: { move, 'best f': fmt(S[0][2]) }, note: `${move[0].toUpperCase()}${move.slice(1)}. Best corner (${fmt(S[0][0])}, ${fmt(S[0][1])}), f = ${fmt(S[0][2])}.` });
  }
  sort();
  return r.result(S[0][0], S[0][1], 8, `${reason} Best corner (${fmt(S[0][0])}, ${fmt(S[0][1])}), f = ${fmt(S[0][2])}.`, { simplex: tri() });
}
