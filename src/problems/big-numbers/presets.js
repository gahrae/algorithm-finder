// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the big-number multiplication page. Each claim links
// to one of these.
import { mulberry32 } from '../../lib/rng.js';

export function randomDigits(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => (i === 0 ? 1 + Math.floor(r() * 9) : Math.floor(r() * 10))).join('');
}

export const presets = [
  { id: 'four-digits', name: '4 digits × 4 digits', input: () => ({ a: '1234', b: '5678' }) },
  { id: 'sixteen-digits', name: '16 digits × 16 digits', input: () => ({ a: randomDigits(16, 3), b: randomDigits(16, 4) }) },
  { id: 'sixty-four-digits', name: '64 digits × 64 digits', input: () => ({ a: randomDigits(64, 5), b: randomDigits(64, 6) }) },
  { id: 'two-fifty-six-digits', name: '256 digits × 256 digits', input: () => ({ a: randomDigits(256, 7), b: randomDigits(256, 8) }) },
  { id: 'unbalanced', name: '64 digits × 4 digits', input: () => ({ a: randomDigits(64, 9), b: '7319' }) },
];
