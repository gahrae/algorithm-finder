// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { floatDet, screenSign } from './predicates.js';
import { runTest, fmt } from './common.js';

export const meta = { id: 'float-naive', name: 'Plain floating point' };

export const pseudocode = [
  'det ← (q.x − p.x)(r.y − p.y) − (q.y − p.y)(r.x − p.x), in floating point',
  'if det > 0: p, q, r turn one way; if det < 0: the other way',
  'if det = 0: report "on the line"',
];

/** Evaluate the orientation determinant in ordinary double-precision arithmetic and take its sign. */
export function solve(points) {
  return runTest(
    points,
    (p, q, r) => {
      const det = floatDet(p, q, r);
      const sign = screenSign(det);
      return { sign, steps: [{ line: det === 0 ? 3 : 2, vars: { det: fmt(det) }, note: `The computed determinant is ${fmt(det)}.` }] };
    },
    { lines: 3 },
  );
}
