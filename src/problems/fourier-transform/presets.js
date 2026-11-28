// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example signals (real samples). Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const r2 = (v) => Math.round(v * 100) / 100;
const wave = (n, parts) => Array.from({ length: n }, (_, t) => r2(parts.reduce((s, [amp, f]) => s + amp * Math.sin((2 * Math.PI * f * t) / n), 0)));

export const presets = [
  { id: 'tone-16', name: 'A pure tone (16 samples, 2 cycles)', input: () => ({ values: wave(16, [[4, 2]]) }) },
  { id: 'two-tones-32', name: 'Two tones mixed (32 samples)', input: () => ({ values: wave(32, [[4, 3], [2, 7]]) }) },
  { id: 'impulse-8', name: 'A single click (8 samples)', input: () => ({ values: [1, 0, 0, 0, 0, 0, 0, 0] }) },
  { id: 'square-64', name: 'Square wave (64 samples)', input: () => ({ values: Array.from({ length: 64 }, (_, t) => (Math.floor(t / 8) % 2 ? -1 : 1)) }) },
  {
    id: 'noisy-128',
    name: 'Noisy tone (128 samples)',
    input: () => {
      const r = mulberry32(17);
      return { values: wave(128, [[3, 10]]).map((v) => r2(v + (r() - 0.5) * 4)) };
    },
  },
  { id: 'twelve', name: '12 samples (not a power of two)', input: () => ({ values: wave(12, [[3, 1], [1, 4]]) }) },
  { id: 'prime-13', name: '13 samples (a prime)', input: () => ({ values: wave(13, [[3, 2]]) }) },
];
