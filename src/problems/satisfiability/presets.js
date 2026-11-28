// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example formulas for the satisfiability page. Each claim links to one.
import { mulberry32 } from '../../lib/rng.js';

const cnf = (list, seed = 1) => ({ rows: list.map((clause) => ({ clause })), seed });

/** Random 3-SAT: m clauses, each with three different variables, random signs. */
export function random3Sat(n, m, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: m }, () => {
    const vars = new Set();
    while (vars.size < 3) vars.add(1 + Math.floor(r() * n));
    return { clause: [...vars].map((v) => (r() < 0.5 ? v : -v)) };
  });
}

/** p pigeons in h holes; x((i−1)h + j) means pigeon i sits in hole j. Unsatisfiable when p > h. */
function pigeonhole(p, h) {
  const x = (i, j) => (i - 1) * h + j;
  const out = [];
  for (let i = 1; i <= p; i++) out.push(Array.from({ length: h }, (_, j) => x(i, j + 1)));
  for (let j = 1; j <= h; j++) for (let a = 1; a <= p; a++) for (let b = a + 1; b <= p; b++) out.push([-x(a, j), -x(b, j)]);
  return out;
}

/** x1, and x(k) implies x(k+1): only the all-true assignment works. */
function chain(n) {
  return [[1], ...Array.from({ length: n - 1 }, (_, k) => [-(k + 1), k + 2])];
}

export const presets = [
  {
    id: 'small',
    name: 'Small formula (5 variables)',
    input: () => cnf([[1, 2, -3], [-1, 3], [-2, 3], [3, 4, 5], [-4, -5], [-3, 4, -1], [5, -2], [-5, 1, 2]]),
  },
  { id: 'chain', name: 'Chain of implications (16 variables)', input: () => cnf(chain(16)) },
  { id: 'pigeonhole', name: '4 pigeons, 3 holes (unsatisfiable)', input: () => cnf(pigeonhole(4, 3)) },
  { id: 'random-40', name: 'Random 3-SAT, 40 variables, 160 clauses', input: () => ({ rows: random3Sat(40, 160, 4), seed: 1 }) },
  { id: 'random-40-unsat', name: 'Random 3-SAT, 40 variables (unsatisfiable)', input: () => ({ rows: random3Sat(40, 160, 7), seed: 1 }) },
  {
    id: 'map-labels',
    name: 'Map labels above or below (2-SAT)',
    // xi true: city i's label goes above it. Each clause rules out one pair of overlapping labels.
    input: () => cnf([[1, 2], [-1, 3], [-2, -3], [3, 4], [-4, 5], [-5, -6], [6, 7], [-7, -1], [2, 8], [-8, -4], [5, 8]]),
  },
  { id: 'unsat-2sat', name: 'Unsatisfiable 2-SAT', input: () => cnf([[1, 2], [1, -2], [-1, 3], [-1, -3]]) },
];
