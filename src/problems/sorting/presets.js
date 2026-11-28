// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the sorting page. Each claim that says "works well" or
// "falls short" links to one of these.
import { mulberry32 } from '../../lib/rng.js';

function random(n, seed, max = 99) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(r() * max));
}

export const presets = [
  { id: 'random-16', name: '16 random numbers', input: () => ({ values: random(16, 3) }) },
  { id: 'sorted', name: 'Already sorted (24)', input: () => ({ values: Array.from({ length: 24 }, (_, i) => 4 * i + 3) }) },
  { id: 'reversed', name: 'Reversed (24)', input: () => ({ values: Array.from({ length: 24 }, (_, i) => 96 - 4 * i) }) },
  {
    id: 'nearly-sorted',
    name: 'Nearly sorted (24)',
    input: () => {
      const v = Array.from({ length: 24 }, (_, i) => 4 * i + 3);
      [v[3], v[4]] = [v[4], v[3]];
      [v[15], v[17]] = [v[17], v[15]];
      return { values: v };
    },
  },
  { id: 'few-distinct', name: 'Few distinct values (24)', input: () => ({ values: random(24, 8, 3).map((x) => x * 20) }) },
  { id: 'random-64', name: '64 random numbers', input: () => ({ values: random(64, 21) }) },
];
