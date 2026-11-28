// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the set packing page. Each row is one set of element numbers.
import { mulberry32 } from '../../lib/rng.js';

const rows = (sets, names) => sets.map((elements, i) => ({ name: names?.[i] ?? `S${i + 1}`, elements }));

function random(nSets, nElements, size, seed) {
  const r = mulberry32(seed);
  return rows(
    Array.from({ length: nSets }, () => {
      const s = new Set();
      while (s.size < size) s.add(1 + Math.floor(r() * nElements));
      return [...s].sort((a, b) => a - b);
    }),
  );
}

export const presets = [
  {
    id: 'meetings',
    name: 'Meetings sharing people (8 people, 6 meetings)',
    input: () => ({ rows: rows([[1, 2, 3], [3, 4], [4, 5, 6], [6, 7], [7, 8, 1], [2, 5, 8]], ['Budget', 'Hiring', 'Launch', 'Design', 'Support', 'Review']) }),
  },
  { id: 'small-blocks', name: 'A small set that blocks two others', input: () => ({ rows: rows([[1, 4], [1, 2, 3], [4, 5, 6]], ['A', 'B', 'C']) }) },
  { id: 'conflict-trap', name: 'Fewest conflicts goes wrong (7 sets)', input: () => ({ rows: rows([[3, 5, 8], [2, 4, 8], [1, 4, 7], [1, 3, 5], [1, 5, 6], [3, 6], [5, 8]]) }) },
  {
    id: 'matching',
    name: 'Pairs only (a graph matching)',
    input: () => ({ rows: rows([[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [1, 4], [2, 5]]) }),
  },
  { id: 'random-24', name: '24 random triples over 30 elements', input: () => ({ rows: random(24, 30, 3, 5) }) },
  { id: 'too-many', name: '36 random triples (beyond exact search)', input: () => ({ rows: random(36, 40, 3, 9) }) },
];
