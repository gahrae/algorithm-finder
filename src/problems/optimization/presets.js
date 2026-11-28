// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the optimization page: a test function, a starting
// point and a step limit. Each claim links to one of these.

export const presets = [
  { id: 'rosenbrock', name: 'Rosenbrock valley from (−1.2, 1)', input: () => ({ fn: 'rosenbrock', x0: -1.2, y0: 1, steps: 200 }) },
  { id: 'bowl', name: 'Round bowl', input: () => ({ fn: 'bowl', x0: 2.5, y0: 1.5, steps: 200 }) },
  { id: 'valley', name: 'Narrow bowl (x² + 25y²)', input: () => ({ fn: 'valley', x0: 2.5, y0: 1.5, steps: 200 }) },
  { id: 'rosenbrock-long', name: 'Rosenbrock with 2,000 steps', input: () => ({ fn: 'rosenbrock', x0: -1.2, y0: 1, steps: 2000 }) },
  { id: 'himmelblau', name: 'Himmelblau from (0, 0)', input: () => ({ fn: 'himmelblau', x0: 0, y0: 0, steps: 200 }) },
  { id: 'kink', name: 'Sharp diagonal valley (not smooth)', input: () => ({ fn: 'kink', x0: -2.3, y0: 1.7, steps: 200 }) },
];
