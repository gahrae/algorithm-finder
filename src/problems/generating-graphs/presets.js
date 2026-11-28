// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example parameter sets for the graph generation page. Each claim links to
// one. Every generator reads the parameters it needs and ignores the rest.

const params = (n, p, m, d, seed = 1) => ({ n, p, m, d, seed });

export const presets = [
  { id: 'small', name: '12 vertices, p = 0.25, m = 16, d = 3', input: () => params(12, 0.25, 16, 3) },
  { id: 'sparse', name: '30 vertices, below the connectivity threshold', input: () => params(30, 0.06, 26, 2) },
  { id: 'connected', name: '30 vertices, above the connectivity threshold', input: () => params(30, 0.2, 87, 4) },
  { id: 'dense', name: '12 vertices, nearly complete (m = 60 of 66)', input: () => params(12, 0.9, 60, 9) },
  { id: 'large', name: '60 vertices, p = 0.05', input: () => params(60, 0.05, 89, 3) },
];
