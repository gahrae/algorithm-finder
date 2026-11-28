// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { runGenerator } from './stats.js';

export const meta = { id: 'lcg', name: 'Linear congruential generator' };

export const A = 1664525;
export const C = 1013904223;

export const pseudocode = [
  'x ← seed mod 2³²',
  'repeat:',
  `    x ← (${A} · x + ${C}) mod 2³²`,
  '    output x',
  'outputs are x / 2³²',
];

const gen = {
  init: (seed) => Math.floor(seed) >>> 0,
  show: (x) => x,
  initNote: 'The state is one 32-bit number.',
  next(x) {
    const nx = (Math.imul(A, x) + C) >>> 0;
    return { state: nx, raw: nx, u: nx / 4294967296, how: `(${A} · ${x} + ${C}) mod 2³² = ${nx}.` };
  },
};

/** x ← a·x + c mod 2^32, with the constants from Numerical Recipes. */
export function solve(input) {
  return runGenerator(gen, input, { init: 1, step: 4, done: 5 });
}
