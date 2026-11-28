// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the bin packing page. Each claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const named = (sizes) => sizes.map((size, i) => ({ name: String.fromCharCode(97 + (i % 26)) + (i >= 26 ? '2' : ''), size }));

function random(n, seed, lo, hi) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => lo + Math.floor(r() * (hi - lo + 1)));
}

export const presets = [
  { id: 'random-16', name: '16 random items', input: () => ({ rows: named(random(16, 4, 10, 70)), capacity: 100 }) },
  { id: 'next-fit-worst', name: 'Halves and tenths, alternating', input: () => ({ rows: named(Array.from({ length: 20 }, (_, i) => (i % 2 ? 10 : 50))), capacity: 100 }) },
  { id: 'small-first', name: 'Small items first, big ones last', input: () => ({ rows: named([...Array(6).fill(20), ...Array(6).fill(70)]), capacity: 100 }) },
  { id: 'ffd-worst', name: 'First fit decreasing worst case', input: () => ({ rows: named([52, 27, 21, 52, 27, 21, 52, 27, 21, 52, 27, 21, 29, 29, 21, 21, 29, 29, 21, 21]), capacity: 100 }) },
  { id: 'best-fit-wins', name: 'Best fit beats first fit', input: () => ({ rows: named([61, 40, 48, 42, 61, 39, 64, 36, 13, 52]), capacity: 100 }) },
  { id: 'first-fit-wins', name: 'First fit beats best fit', input: () => ({ rows: named([58, 31, 53, 66, 12, 48, 23, 28, 56, 46]), capacity: 100 }) },
  { id: 'random-40', name: '40 random items', input: () => ({ rows: named(random(40, 9, 5, 60)), capacity: 100 }) },
];
