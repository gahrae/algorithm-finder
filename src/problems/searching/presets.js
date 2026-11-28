// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the searching page. Each claim that says "works well"
// or "falls short" links to one of these.
import { mulberry32 } from '../../lib/rng.js';

/** n distinct sorted values from 1 to max, chosen with a seeded generator. */
export function sortedDistinct(n, seed, max = 99) {
  const r = mulberry32(seed);
  const set = new Set();
  while (set.size < n) set.add(1 + Math.floor(r() * max));
  return [...set].sort((a, b) => a - b);
}

function random(n, seed, max = 99) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(r() * max));
}

export const presets = [
  {
    id: 'sorted-32',
    name: '32 sorted numbers',
    input: () => {
      const values = sortedDistinct(32, 5);
      return { values, target: values[22] };
    },
  },
  { id: 'evenly-spaced', name: 'Evenly spaced (64)', input: () => ({ values: Array.from({ length: 64 }, (_, i) => 3 * i + 2), target: 3 * 50 + 2 }) },
  { id: 'outlier', name: 'One huge value at the end (32)', input: () => ({ values: [...Array.from({ length: 31 }, (_, i) => i + 1), 1000], target: 30 }) },
  {
    id: 'near-start',
    name: 'Target near the front (64)',
    input: () => {
      const values = sortedDistinct(64, 11, 200);
      return { values, target: values[2] };
    },
  },
  {
    id: 'missing',
    name: 'Target not in the list (32)',
    input: () => {
      const values = sortedDistinct(32, 5);
      let target = 50;
      while (values.includes(target)) target++;
      return { values, target };
    },
  },
  {
    id: 'unsorted',
    name: 'Unsorted list (16)',
    input: () => {
      const values = random(16, 4);
      return { values, target: values[11] };
    },
  },
];
