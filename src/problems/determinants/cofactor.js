// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fmt, grid, minor } from './common.js';

export const meta = { id: 'cofactor', name: 'Cofactor (Laplace) expansion' };

export const MAX_N = 9;

export const pseudocode = [
  'det(M): if M is 1 × 1, return its only entry',
  '    total ← 0',
  '    for j ← 1 to n:',
  '        total ← total + (−1)^(1+j) × M[1][j] × det(M without row 1 and column j)',
  '    return total',
];

/** Expand along the first row, recursively: n! products in effect. */
export function solve({ matrix }) {
  const n = matrix.length;
  const trace = createTrace(1500);
  if (n > MAX_N) return { error: `Cofactor expansion is limited to ${MAX_N} × ${MAX_N} here: ${n} × ${n} would take over ${(n * 600000).toLocaleString()} multiplications.` };
  let mul = 0;
  function det(M, depth) {
    const k = M.length;
    if (k === 1) return M[0][0];
    let total = 0;
    for (let j = 0; j < k; j++) {
      const sub = det(minor(M, 0, j), depth + 1);
      const term = (j % 2 ? -1 : 1) * M[0][j] * sub;
      mul++;
      total += term;
      if (depth <= 1) {
        const marks = { [`0,${j}`]: 'hot' };
        for (let i = 1; i < k; i++) for (let c = 0; c < k; c++) if (c !== j) marks[`${i},${c}`] = 'accent';
        trace.push({ line: 4, grids: [grid(depth ? 'Minor being expanded' : 'Matrix', M, marks)], vars: { depth, multiplications: mul, 'running total': fmt(total) }, note: `${depth ? 'Inside a minor: ' : ''}${j % 2 ? '−' : '+'}${fmt(M[0][j])} × det(${k - 1} × ${k - 1} minor = ${fmt(sub)}) = ${fmt(term)}.` });
      }
    }
    return total;
  }
  const value = n === 0 ? 1 : det(matrix, 0);
  return {
    quantity: 'determinant',
    value,
    summary: { Determinant: fmt(value), Multiplications: mul },
    trace: trace.finish({ line: n <= 1 ? 1 : 5, grids: [grid('Matrix', matrix)], vars: { multiplications: mul }, note: n ? `det = ${fmt(value)}, after ${mul} multiplications.` : 'The determinant of the empty matrix is 1 by convention.' }),
  };
}
