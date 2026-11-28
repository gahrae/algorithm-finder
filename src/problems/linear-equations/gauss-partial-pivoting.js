// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { eliminate } from './elimination.js';

export const meta = { id: 'gauss-partial-pivoting', name: 'Gaussian elimination with partial pivoting' };

export const pseudocode = [
  'for k ← 1 to n:',
  '    p ← the row at or below k with the largest |A[p][k]|; swap rows p and k',
  '    if A[k][k] = 0: the matrix is singular, stop',
  '    for each row i below k:',
  '        f ← A[i][k] / A[k][k]; row i ← row i − f × row k   (also b[i])',
  'for i ← n down to 1:',
  '    x[i] ← (b[i] − Σ_{j > i} A[i][j] x[j]) / A[i][i]',
  'return x (or "singular")',
];

/** Elimination that always divides by the largest available entry in the column. */
export function solve(input) {
  return eliminate(input, { pivoting: true, lines: { pivot: 2, pick: 3, swap: 2, factor: 5, back: 7, done: 8 } });
}
