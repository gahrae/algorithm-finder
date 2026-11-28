// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { iterate } from './iterate.js';

export const meta = { id: 'gauss-seidel', name: 'Gauss–Seidel iteration' };

export const pseudocode = [
  'x ← 0 (any starting guess)',
  'repeat:',
  '    for i ← 1 to n:',
  '        x[i] ← (b[i] − Σ_{j ≠ i} A[i][j] x[j]) / A[i][i]   (uses the x[j] just updated)',
  '    stop when no x[i] changed by more than the tolerance, or the values blow up',
  'return x',
];

/** Sweep through the equations, solving each for its own variable with the newest values. */
export function solve(input) {
  return iterate(input, { inPlace: true, lines: { start: 1, sweep: 2, update: 4, test: 5, done: 6 } });
}
