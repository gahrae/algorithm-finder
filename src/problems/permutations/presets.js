// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the permutations page. Each claim that says "works
// well" or "falls short" links to one of these.

export const presets = [
  { id: 'n-3', name: 'n = 3 (6 permutations)', input: () => ({ n: 3 }) },
  { id: 'n-4', name: 'n = 4 (24 permutations)', input: () => ({ n: 4 }) },
  { id: 'n-6', name: 'n = 6 (720 permutations)', input: () => ({ n: 6 }) },
  { id: 'n-8', name: 'n = 8 (40,320 permutations)', input: () => ({ n: 8 }) },
];
