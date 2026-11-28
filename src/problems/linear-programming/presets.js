// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example linear programs: maximise c·(x, y) subject to rows a·x + b·y ≤ r
// and x, y ≥ 0. Each "works well" / "falls short" claim links to one of these.

/** A quarter-disc cut out by k lines touching a circle round the origin (a many-sided corner region). */
function roundish(k, c) {
  const rows = [];
  for (let i = 0; i < k; i++) {
    const t = ((i + 0.5) * Math.PI) / 2 / k;
    rows.push([Math.round(Math.cos(t) * 100) / 100, Math.round(Math.sin(t) * 100) / 100, 10]);
  }
  return { c, matrix: rows };
}

export const presets = [
  { id: 'factory', name: 'Two products, three machines', input: () => ({ c: [3, 5], matrix: [[1, 0, 4], [0, 2, 12], [3, 2, 18]] }) },
  { id: 'many-sides', name: '16 constraints, objective mostly y', input: () => roundish(16, [1, 10]) },
  { id: 'many-sides-diagonal', name: '16 constraints, objective x + y', input: () => roundish(16, [1, 1]) },
  { id: 'unbounded', name: 'Unbounded (a strip going on forever)', input: () => ({ c: [1, 1], matrix: [[1, -1, 2], [-1, 1, 3]] }) },
  { id: 'infeasible', name: 'Infeasible (no point fits)', input: () => ({ c: [1, -1], matrix: [[2, 1, 1], [-1, -1, -2]] }) },
  { id: 'origin-outside', name: 'Origin not allowed (a minimum cost)', input: () => ({ c: [-2, -3], matrix: [[-1, -1, -4], [-1, -3, -6], [1, 0, 8], [0, 1, 8]] }) },
  { id: 'degenerate', name: 'Three lines through one corner', input: () => ({ c: [1, 1], matrix: [[1, 0, 2], [0, 1, 2], [1, 1, 4]] }) },
];
