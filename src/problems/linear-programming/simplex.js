// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { simplex } from './simplex-core.js';

export const meta = { id: 'simplex', name: "Simplex (Dantzig's rule)" };

export const pseudocode = [
  'start at the origin (all slack variables basic); needs every right-hand side ≥ 0',
  'repeat:',
  '    entering ← the variable with the most negative reduced cost; if none, stop: optimal',
  '    leaving ← the row with the smallest ratio rhs / entry among positive entries; if none: unbounded',
  '    pivot: move along the edge to the next corner',
  'return the current corner',
];

/** Walk from corner to corner, each time along the edge whose objective coefficient is largest. */
export function solve(input) {
  return simplex(input, {
    rule: (z) => {
      let e = -1;
      for (let j = 0; j < z.length; j++) if (z[j] < -1e-9 && (e < 0 || z[j] < z[e])) e = j;
      return e;
    },
    lines: { start: 1, choose: 3, unbounded: 4, pivot: 5, done: 6 },
  });
}
