// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { iterate } from './iterate.js';

export const meta = { id: 'jacobi', name: 'Jacobi iteration' };

export const pseudocode = [
  'x ← 0 (any starting guess)',
  'repeat:',
  '    for i ← 1 to n (all at once, from the old x):',
  "        new[i] ← (b[i] − Σ_{j ≠ i} A[i][j] x[j]) / A[i][i]",
  '    x ← new; stop when no x[i] changed by more than the tolerance, or the values blow up',
  'return x',
];

/** Like Gauss–Seidel, but every update in a sweep reads only the previous sweep's values. */
export function solve(input) {
  return iterate(input, { inPlace: false, lines: { start: 1, sweep: 2, update: 4, test: 5, done: 6 } });
}
