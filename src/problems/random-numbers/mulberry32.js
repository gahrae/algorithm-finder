// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { runGenerator } from './stats.js';

export const meta = { id: 'mulberry32', name: 'Mulberry32' };

export const pseudocode = [
  's ← seed mod 2³²',
  'repeat:',
  '    s ← s + 0x6D2B79F5 (mod 2³²)   (the state just counts up in big steps)',
  '    t ← scramble(s): two multiply-and-XOR-shift rounds, then a final XOR-shift',
  '    output t',
  'outputs are t / 2³²',
];

const gen = {
  init: (seed) => Math.floor(seed) >>> 0,
  show: (s) => s,
  initNote: 'The state is one 32-bit counter.',
  next(s) {
    const a = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const out = (t ^ (t >>> 14)) >>> 0;
    return { state: a, raw: out, u: out / 4294967296, how: `counter ${a} scrambled to ${out}.` };
  },
};

/** A counter stepped by a large odd constant, passed through a mixing function. */
export function solve(input) {
  return runGenerator(gen, input, { init: 1, step: 4, done: 6 });
}
