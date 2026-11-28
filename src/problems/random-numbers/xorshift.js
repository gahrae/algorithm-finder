// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { runGenerator } from './stats.js';

export const meta = { id: 'xorshift', name: 'Xorshift32' };

export const pseudocode = [
  'x ← seed mod 2³² (if that is 0, use 1: the state must never be 0)',
  'repeat:',
  '    x ← x XOR (x << 13);  x ← x XOR (x >> 17);  x ← x XOR (x << 5)   (all on 32 bits)',
  '    output x',
  'outputs are x / 2³²',
];

const gen = {
  init: (seed) => Math.floor(seed) >>> 0 || 1,
  show: (x) => x,
  initNote: 'The state is one non-zero 32-bit number.',
  next(x) {
    let y = x;
    y ^= y << 13;
    y ^= y >>> 17;
    y ^= y << 5;
    y >>>= 0;
    return { state: y, raw: y, u: y / 4294967296, how: `three shift-and-XOR steps turn ${x} into ${y}.` };
  },
};

/** Marsaglia's 32-bit xorshift with shifts 13, 17, 5. */
export function solve(input) {
  return runGenerator(gen, input, { init: 1, step: 3, done: 5 });
}
