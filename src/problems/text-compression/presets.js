// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the text compression page. Each claim links to one.
import { mulberry32 } from '../../lib/rng.js';

function dna(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 'ACGT'[Math.floor(r() * 4)]).join('');
}

export const presets = [
  { id: 'runs', name: 'Long runs (like a scanned page)', input: () => ({ text: 'W'.repeat(60) + 'B'.repeat(4) + 'W'.repeat(50) + 'B'.repeat(10) + 'W'.repeat(56) }) },
  { id: 'english', name: 'An English sentence', input: () => ({ text: 'the quick brown fox jumps over the lazy dog and keeps running through the green field' }) },
  { id: 'repeated', name: 'A phrase repeated', input: () => ({ text: 'to be or not to be, '.repeat(6) }) },
  { id: 'tobe', name: 'TOBEORNOTTOBEORTOBEORNOT', input: () => ({ text: 'TOBEORNOTTOBEORTOBEORNOT' }) },
  { id: 'dna', name: 'Random DNA (4 letters)', input: () => ({ text: dna(200, 7) }) },
  { id: 'all-different', name: 'Every character different', input: () => ({ text: 'abcdefghijklmnopqrstuvwxyz0123456789' }) },
];
