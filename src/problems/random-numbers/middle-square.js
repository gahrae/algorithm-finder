// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { runGenerator } from './stats.js';

export const meta = { id: 'middle-square', name: 'Middle-square (4 digits)' };

export const pseudocode = [
  'x ← seed mod 10000   (a 4-digit number, leading zeros allowed)',
  'repeat:',
  '    square x and write it with 8 digits (pad with zeros on the left)',
  '    x ← the middle 4 digits;  output x',
  'outputs are x / 10000',
];

const gen = {
  init: (seed) => ((Math.floor(seed) % 10000) + 10000) % 10000,
  show: (x) => String(x).padStart(4, '0'),
  initNote: 'The state is a single 4-digit number.',
  next(x) {
    const sq = String(x * x).padStart(8, '0');
    const nx = Number(sq.slice(2, 6));
    return { state: nx, raw: nx, u: nx / 10000, how: `${String(x).padStart(4, '0')}² = ${sq}; middle digits ${sq.slice(2, 6)}.` };
  },
};

/** Von Neumann's method: square, keep the middle digits. */
export function solve(input) {
  return runGenerator(gen, input, { init: 1, step: 4, done: 5 });
}
