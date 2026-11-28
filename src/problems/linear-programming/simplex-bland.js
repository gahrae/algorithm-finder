// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { simplex } from './simplex-core.js';

export const meta = { id: 'simplex-bland', name: "Simplex (Bland's rule)" };

export const pseudocode = [
  'start at the origin (all slack variables basic); needs every right-hand side ≥ 0',
  'repeat:',
  '    entering ← the lowest-numbered variable with a negative reduced cost; if none, stop: optimal',
  '    leaving ← the row with the smallest ratio; on a tie, the lowest-numbered basic variable; if none: unbounded',
  '    pivot: move along the edge to the next corner',
  'return the current corner',
];

/** The same walk, but always taking the first improving variable: slower, yet it can never cycle. */
export function solve(input) {
  return simplex(input, {
    rule: (z) => z.findIndex((v) => v < -1e-9),
    lines: { start: 1, choose: 3, unbounded: 4, pivot: 5, done: 6 },
  });
}
