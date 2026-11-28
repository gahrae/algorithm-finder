// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the knapsack page. Each "works well" / "falls short"
// claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const item = (name, weight, value) => ({ name, weight, value });

function random(n, seed, maxW, maxV) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => item(String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : ''), 1 + Math.floor(r() * maxW), 1 + Math.floor(r() * maxV)));
}

export const presets = [
  {
    id: 'camping',
    name: 'Packing for a hike (6 items)',
    input: () => ({
      rows: [item('tent', 5, 10), item('stove', 3, 7), item('food', 4, 8), item('water', 2, 6), item('camera', 1, 3), item('book', 2, 2)],
      capacity: 10,
    }),
  },
  {
    id: 'greedy-trap',
    name: 'Greedy trap (3 items)',
    input: () => ({ rows: [item('A', 6, 9), item('B', 5, 7), item('C', 5, 7)], capacity: 10 }),
  },
  {
    id: 'one-big-item',
    name: 'One big item and a small one',
    input: () => ({ rows: [item('small', 1, 2), item('big', 10, 10)], capacity: 10 }),
  },
  { id: 'random-16', name: '16 random items', input: () => ({ rows: random(16, 5, 20, 40), capacity: 60 }) },
  { id: 'many-items', name: '24 items (too many to try every subset)', input: () => ({ rows: random(24, 11, 15, 30), capacity: 50 }) },
  {
    id: 'large-weights',
    name: 'Large weights (capacity 10,000)',
    input: () => ({ rows: random(12, 17, 3000, 100).map((r) => ({ ...r, weight: r.weight + 500 })), capacity: 10000 }),
  },
];
