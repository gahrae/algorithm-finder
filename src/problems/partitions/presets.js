// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the partitions page. Each claim that says "works well"
// or "falls short" links to one of these.

export const presets = [
  { id: 'n-5', name: 'n = 5 (7 partitions)', input: () => ({ n: 5 }) },
  { id: 'n-12', name: 'n = 12 (77 partitions)', input: () => ({ n: 12 }) },
  { id: 'n-30', name: 'n = 30 (5,604 partitions)', input: () => ({ n: 30 }) },
  { id: 'n-100', name: 'n = 100 (count only)', input: () => ({ n: 100 }) },
];
