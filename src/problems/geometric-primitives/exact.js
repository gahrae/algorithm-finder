// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { exactSign } from './predicates.js';
import { runTest } from './common.js';

export const meta = { id: 'exact', name: 'Exact arithmetic (BigInt)' };

export const pseudocode = [
  'write each coordinate exactly as an integer times a power of two',
  'scale all six by the same power of two, so they become whole numbers',
  'compute the determinant with exact big-integer arithmetic',
  'its sign is the true answer',
];

/** Every double is an integer times a power of two, so the determinant can be computed exactly with BigInt. */
export function solve(points) {
  return runTest(
    points,
    (p, q, r, counter) => {
      counter.exact++;
      const sign = exactSign(p, q, r);
      return { sign, steps: [{ line: 3, vars: { sign }, note: 'Computed with big integers: no rounding at any step.' }] };
    },
    { lines: 4 },
  );
}
