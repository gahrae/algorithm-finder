// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the selection page. Each claim that says "works well"
// or "falls short" links to one of these.
import { mulberry32 } from '../../lib/rng.js';

export function random(n, seed, max = 99) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(r() * max));
}

export const presets = [
  { id: 'median-15', name: 'Median of 15 random numbers', input: () => ({ values: random(15, 3), k: 8 }) },
  { id: 'median-64', name: 'Median of 64 random numbers', input: () => ({ values: random(64, 21), k: 32 }) },
  { id: 'smallest-64', name: 'Smallest of 64 random numbers', input: () => ({ values: random(64, 21), k: 1 }) },
  { id: 'sorted-smallest', name: 'Sorted list, smallest item (32)', input: () => ({ values: Array.from({ length: 32 }, (_, i) => 3 * i + 4), k: 1 }) },
  { id: 'sorted-median', name: 'Sorted list, median (32)', input: () => ({ values: Array.from({ length: 32 }, (_, i) => 3 * i + 4), k: 16 }) },
];
