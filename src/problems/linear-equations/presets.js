// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example systems Ax = b. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

/** A random n × n system whose diagonal outweighs the rest of each row. */
function dominant(n, seed) {
  const r = mulberry32(seed);
  const A = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.round(r() * 8 - 4)));
  A.forEach((row, i) => (row[i] = row.reduce((s, v, j) => s + (j === i ? 0 : Math.abs(v)), 0) + 1 + Math.round(r() * 3)));
  const b = Array.from({ length: n }, () => Math.round(r() * 20 - 10));
  return { matrix: A, b };
}

export const presets = [
  { id: 'textbook-3x3', name: '3 equations (textbook example)', input: () => ({ matrix: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], b: [8, -11, -3] }) },
  { id: 'zero-pivot', name: 'A zero lands on the diagonal', input: () => ({ matrix: [[1, -1, 2], [0, 0, -1], [0, 2, -1]], b: [8, -11, -3] }) },
  { id: 'tiny-pivot', name: 'Tiny pivot (1e-20)', input: () => ({ matrix: [[1e-20, 1], [1, 1]], b: [1, 2] }) },
  { id: 'diagonally-dominant', name: 'Diagonally dominant 4 × 4', input: () => ({ matrix: [[10, -1, 2, 0], [-1, 11, -1, 3], [2, -1, 10, -1], [0, 3, -1, 8]], b: [6, 25, -11, 15] }) },
  { id: 'not-dominant', name: '2 × 2, not diagonally dominant', input: () => ({ matrix: [[2, 3], [5, 7]], b: [11, 13] }) },
  { id: 'singular', name: 'Singular (no unique solution)', input: () => ({ matrix: [[1, 2, 3], [2, 4, 6], [1, 0, 1]], b: [6, 12, 2] }) },
  { id: 'dominant-8', name: 'Diagonally dominant 8 × 8', input: () => dominant(8, 5) },
];
