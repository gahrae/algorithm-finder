// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example matrices. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

export function randomMatrix(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(r() * 9) - 4));
}

const ones = (n) => Array.from({ length: n }, () => new Array(n).fill(1));

export const presets = [
  { id: 'three', name: '3 × 3 (1 to 9)', input: () => ({ matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] }) },
  { id: 'random-6', name: 'Random 6 × 6', input: () => ({ matrix: randomMatrix(6, 11) }) },
  { id: 'random-8', name: 'Random 8 × 8', input: () => ({ matrix: randomMatrix(8, 12) }) },
  { id: 'all-ones-6', name: 'All ones, 6 × 6', input: () => ({ matrix: ones(6) }) },
  { id: 'derangements-6', name: 'Ones off the diagonal, 6 × 6 (derangements)', input: () => ({ matrix: ones(6).map((r, i) => r.map((v, j) => (i === j ? 0 : 1))) }) },
  { id: 'triangular', name: 'Upper triangular 5 × 5', input: () => ({ matrix: [[2, 7, 1, 8, 2], [0, 3, 1, 4, 1], [0, 0, -1, 5, 9], [0, 0, 0, 2, 6], [0, 0, 0, 0, 5]] }) },
  { id: 'swap-needed', name: 'Zero in the top-left corner', input: () => ({ matrix: [[0, 2, 1], [3, 1, 4], [1, 5, 9]] }) },
];
