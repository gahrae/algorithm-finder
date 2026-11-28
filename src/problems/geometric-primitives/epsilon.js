// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { floatDet, screenSign } from './predicates.js';
import { runTest, fmt } from './common.js';

export const meta = { id: 'epsilon', name: 'Floating point with a tolerance (ε = 10⁻⁹)' };

export const EPS = 1e-9;

export const pseudocode = [
  'det ← (q.x − p.x)(r.y − p.y) − (q.y − p.y)(r.x − p.x), in floating point',
  'if |det| < ε: report "on the line"',
  'otherwise: the sign of det gives the side',
];

/** The plain test, but any determinant smaller than a fixed tolerance counts as zero. */
export function solve(points) {
  return runTest(
    points,
    (p, q, r) => {
      const det = floatDet(p, q, r);
      const small = Math.abs(det) < EPS;
      return { sign: small ? 0 : screenSign(det), steps: [{ line: small ? 2 : 3, vars: { det: fmt(det), ε: EPS }, note: small ? `|det| = ${fmt(Math.abs(det))} is below ε, so call it collinear.` : `|det| = ${fmt(Math.abs(det))} is at least ε; use its sign.` }] };
    },
    { lines: 3 },
  );
}
