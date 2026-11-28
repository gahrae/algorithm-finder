// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the subsets page. Each claim that says "works well"
// or "falls short" links to one of these.

export const presets = [
  { id: 'n-3', name: 'n = 3 (8 subsets)', input: () => ({ n: 3 }) },
  { id: 'n-4', name: 'n = 4 (16 subsets)', input: () => ({ n: 4 }) },
  { id: 'n-10', name: 'n = 10 (1,024 subsets)', input: () => ({ n: 10 }) },
];
