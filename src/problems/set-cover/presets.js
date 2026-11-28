// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the set cover page. Each row is one set of element numbers.
import { mulberry32 } from '../../lib/rng.js';

const rows = (sets, names) => sets.map((elements, i) => ({ name: names?.[i] ?? `S${i + 1}`, elements }));

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Wikipedia's tight example for greedy: disjoint sets of size 2, 4, 8, ... and two halves T0, T1. */
function greedyTrap(k) {
  const S = [];
  let next = 1;
  for (let i = 1; i <= k; i++) {
    S.push(range(next, next + 2 ** i - 1));
    next += 2 ** i;
  }
  const T0 = S.flatMap((s) => s.slice(0, s.length / 2));
  const T1 = S.flatMap((s) => s.slice(s.length / 2));
  return rows([...S, T0, T1], [...S.map((_, i) => `S${i + 1}`), 'T0', 'T1']);
}

function random(nSets, nElements, size, seed) {
  const r = mulberry32(seed);
  const sets = Array.from({ length: nSets }, () => {
    const s = new Set();
    while (s.size < size) s.add(1 + Math.floor(r() * nElements));
    return [...s].sort((a, b) => a - b);
  });
  // Make sure every element 1..nElements is in some set.
  for (let x = 1; x <= nElements; x++) if (!sets.some((s) => s.includes(x))) sets[x % nSets].push(x);
  return rows(sets.map((s) => s.sort((a, b) => a - b)));
}

/** A cycle of 10 vertices as a set system: elements are edges, sets are vertices. Every element is in exactly 2 sets. */
function cycleEdges(n) {
  return rows(
    range(0, n - 1).map((v) => [v === 0 ? n : v, v + 1].sort((a, b) => a - b)),
    range(0, n - 1).map((v) => `v${v}`),
  );
}

export const presets = [
  { id: 'wikipedia', name: 'Small example (5 elements, 4 sets)', input: () => ({ rows: rows([[1, 2, 3], [2, 4], [3, 4], [4, 5]]) }) },
  { id: 'greedy-trap', name: 'Greedy trap (sets of 2, 4, 8, 16, 32)', input: () => ({ rows: greedyTrap(5) }) },
  {
    id: 'popular-element',
    name: 'One element in every set',
    input: () => ({ rows: rows([[1, 2, 3, 4, 5, 6], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7, 8]]) }),
  },
  { id: 'cycle', name: 'Edges of a 10-cycle (each element in 2 sets)', input: () => ({ rows: cycleEdges(10) }) },
  { id: 'random-20', name: '20 random sets over 30 elements', input: () => ({ rows: random(20, 30, 5, 7) }) },
  { id: 'too-many', name: '36 random sets (beyond exact search)', input: () => ({ rows: random(36, 40, 4, 11) }) },
];
