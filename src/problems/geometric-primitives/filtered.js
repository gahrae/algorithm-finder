// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { exactSign, screenSign } from './predicates.js';
import { runTest, fmt } from './common.js';

export const meta = { id: 'filtered', name: 'Floating-point filter, exact when unsure' };

// Shewchuk's first-stage error bound for the 2D orientation determinant,
// as used in his predicates and in the robust-predicates library.
const EPSILON = 2 ** -53;
const BOUND = (3 + 16 * EPSILON) * EPSILON;

export const pseudocode = [
  'left ← (p.x − r.x)(q.y − r.y); right ← (p.y − r.y)(q.x − r.x), in floating point',
  'det ← left − right; bound ← (3 + 16u)·u·(|left| + |right|), with u = 2⁻⁵³',
  'if |det| > bound: its sign is guaranteed correct; return it',
  'otherwise: compute the sign exactly',
];

/** Compute in floating point with a proven error bound; only when the result is too close to zero, fall back to exact arithmetic. */
export function solve(points) {
  return runTest(
    points,
    (p, q, r, counter) => {
      const left = (p.x - r.x) * (q.y - r.y);
      const right = (p.y - r.y) * (q.x - r.x);
      const det = left - right;
      const bound = BOUND * (Math.abs(left) + Math.abs(right));
      if (Math.abs(det) > bound) {
        // Pivoting on r instead of p gives the same determinant, so the same sign convention.
        return { sign: screenSign(det), steps: [{ line: 3, vars: { det: fmt(det), bound: fmt(bound) }, note: 'The float result is farther from zero than its worst possible error: trust its sign.' }] };
      }
      counter.exact++;
      return { sign: exactSign(p, q, r), steps: [{ line: 4, vars: { det: fmt(det), bound: fmt(bound) }, note: 'Too close to zero to trust: compute exactly.' }] };
    },
    { lines: 4 },
  );
}
