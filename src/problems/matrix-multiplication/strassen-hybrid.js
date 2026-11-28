// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { strassen } from './strassen-core.js';

export const meta = { id: 'strassen-hybrid', name: 'Strassen with a cutoff (4 × 4)' };

export const CUTOFF = 4;

export const pseudocode = [
  'pad A and B with zeros to N × N, N a power of two',
  'multiply(P, R): if P is 4 × 4 or smaller, use the triple loop',
  '    split P and R into four N/2 × N/2 blocks each',
  '    M1 … M7 ← seven products of sums of blocks (recursive)',
  '    C11 ← M1 + M4 − M5 + M7; C12 ← M3 + M5; C21 ← M2 + M4; C22 ← M1 − M2 + M3 + M6',
  'return the top-left part of C',
];

/** Strassen's split for big blocks, the ordinary method once blocks are small. */
export function solve(input) {
  return strassen(input, { cutoff: CUTOFF, lines: { pad: 1, base: 2, split: 3, product: 4, combine: 5, done: 6 } });
}
