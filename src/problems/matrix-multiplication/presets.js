// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example matrix pairs. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

export function randomMatrix(r, c, seed) {
  const rnd = mulberry32(seed);
  return Array.from({ length: r }, () => Array.from({ length: c }, () => Math.floor(rnd() * 10) - 4));
}

const pair = (x, y, z, seed) => ({ A: randomMatrix(x, y, seed), B: randomMatrix(y, z, seed + 100) });

export const presets = [
  { id: 'two', name: '2 × 2 times 2 × 2', input: () => ({ A: [[1, 3], [7, 5]], B: [[6, 8], [4, 2]] }) },
  { id: 'four', name: '4 × 4 times 4 × 4', input: () => pair(4, 4, 4, 1) },
  { id: 'eight', name: '8 × 8 times 8 × 8', input: () => pair(8, 8, 8, 2) },
  { id: 'sixteen', name: '16 × 16 times 16 × 16', input: () => pair(16, 16, 16, 3) },
  { id: 'five', name: '5 × 5 (not a power of two)', input: () => pair(5, 5, 5, 4) },
  { id: 'rectangular', name: '3 × 6 times 6 × 2', input: () => pair(3, 6, 2, 5) },
];
