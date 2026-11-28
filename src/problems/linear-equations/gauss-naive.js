// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { eliminate } from './elimination.js';

export const meta = { id: 'gauss-naive', name: 'Gaussian elimination (no pivoting)' };

export const pseudocode = [
  'for k ← 1 to n:',
  '    pivot ← A[k][k]; if it is 0, stop (this version never swaps rows)',
  '    for each row i below k:',
  '        f ← A[i][k] / pivot; row i ← row i − f × row k   (also b[i])',
  'for i ← n down to 1:',
  '    x[i] ← (b[i] − Σ_{j > i} A[i][j] x[j]) / A[i][i]',
  'return x',
];

/** Textbook elimination: use the diagonal entry as the pivot, whatever it is. */
export function solve(input) {
  return eliminate(input, { pivoting: false, lines: { pivot: 2, pick: 2, swap: 2, factor: 4, back: 6, done: 7 } });
}
