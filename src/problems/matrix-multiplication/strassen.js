// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { strassen } from './strassen-core.js';

export const meta = { id: 'strassen', name: "Strassen's algorithm" };

export const pseudocode = [
  'pad A and B with zeros to N × N, N a power of two',
  'multiply(P, R): if P is 1 × 1, return P × R',
  '    split P and R into four N/2 × N/2 blocks each',
  '    M1 … M7 ← seven products of sums of blocks (recursive)',
  '    C11 ← M1 + M4 − M5 + M7; C12 ← M3 + M5; C21 ← M2 + M4; C22 ← M1 − M2 + M3 + M6',
  'return the top-left part of C',
];

/** Seven half-size products instead of eight, all the way down to single numbers. */
export function solve(input) {
  return strassen(input, { cutoff: 1, lines: { pad: 1, base: 2, split: 3, product: 4, combine: 5, done: 6 } });
}
