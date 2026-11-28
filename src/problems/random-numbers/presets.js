// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the random number page. Each claim links to one of these.

export const presets = [
  { id: 'dice-1200', name: '1,200 die rolls, seed 42', input: () => ({ seed: 42, count: 1200 }) },
  { id: 'short-cycle', name: 'Seed 540 (middle-square cycle)', input: () => ({ seed: 540, count: 200 }) },
  { id: 'to-zero', name: 'Seed 1234, 200 outputs', input: () => ({ seed: 1234, count: 200 }) },
  { id: 'dice-5000', name: '5,000 die rolls, seed 2026', input: () => ({ seed: 2026, count: 5000 }) },
  { id: 'few-rolls', name: '30 die rolls, seed 7', input: () => ({ seed: 7, count: 30 }) },
];
