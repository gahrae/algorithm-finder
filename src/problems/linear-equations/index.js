// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The linear equations problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as gaussNaive from './gauss-naive.js';
import * as gaussPartial from './gauss-partial-pivoting.js';
import * as gaussSeidel from './gauss-seidel.js';
import * as jacobi from './jacobi.js';
import { residual, fmt } from './common.js';

export const algorithms = [gaussNaive, gaussPartial, gaussSeidel, jacobi];

export { presets } from './presets.js';

export const kind = 'grid';
export const defaults = ['gauss-naive', 'gauss-partial-pivoting'];

const MAX_N = 10;

export const options = {
  fields: [
    { key: 'matrix', label: 'Coefficients A (one equation per line)', type: 'matrix', rows: 5 },
    { key: 'b', label: 'Right-hand side b', type: 'numbers' },
  ],
  validate(input) {
    const A = input.matrix;
    const n = A.length;
    if (n > MAX_N) return `At most ${MAX_N} equations.`;
    if (A.some((r) => r.length !== n)) return `A must be square: ${n} rows of ${n} numbers.`;
    if (input.b.length !== n) return `b needs ${n} numbers, one per equation.`;
    return null;
  },
  hint: 'Each line of A is one equation; b holds the right-hand sides. Orange is the pivot, faded cells have been cleared to zero, and the row being changed is highlighted.',
};

export const edgeCases = () => [
  { name: 'empty system', input: { matrix: [], b: [] } },
  { name: 'one equation', input: { matrix: [[4]], b: [10] } },
  { name: 'one equation, zero coefficient', input: { matrix: [[0]], b: [1] } },
  { name: 'identity', input: { matrix: [[1, 0], [0, 1]], b: [3, -2] } },
];

/** Is A singular? Elimination with partial pivoting and a relative tolerance. */
export function isSingular(A) {
  const M = A.map((r) => [...r]);
  const n = M.length;
  const scale = Math.max(1, ...M.flat().map(Math.abs));
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) <= 1e-12 * scale) return true;
    [M[p], M[k]] = [M[k], M[p]];
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j < n; j++) M[i][j] -= f * M[k][j];
    }
  }
  return false;
}

const relResidual = (input, x) => residual(input.matrix, input.b, x) / Math.max(1, ...input.b.map(Math.abs));

/**
 * Structural check. A "singular" answer must be right, an iterative method
 * that says it converged must have a small residual, and any x must have one
 * number per unknown. A direct method's x may be inaccurate (that is what the
 * tiny-pivot example shows); check() reports the residual.
 */
export function validate(input, res) {
  const n = input.matrix.length;
  if (res.singular) return isSingular(input.matrix) ? null : 'reported singular, but the matrix is not';
  if (!Array.isArray(res.x) || res.x.length !== n || res.x.some((v) => typeof v !== 'number')) return `x must have ${n} numbers`;
  if (res.converged && relResidual(input, res.x) > 1e-6) return 'reported convergence but Ax is far from b';
  return null;
}

export function check(input, res) {
  if (res.singular) return { ok: true, text: 'Singular' };
  if (res.converged === false) return { ok: false, text: res.summary?.Status ?? 'Did not converge' };
  const r = relResidual(input, res.x);
  return r <= 1e-9 ? { ok: true, text: 'Solved' } : { ok: false, text: `Wrong: Ax misses b by ${fmt(residual(input.matrix, input.b, res.x))}` };
}

export function resultsNote(input) {
  const n = input.matrix.length;
  return n ? `${n} equations. Elimination needs n(n + 1)/2 + (2n³ + 3n² − 5n)/6 = ${(n * (n + 1)) / 2 + (2 * n ** 3 + 3 * n ** 2 - 5 * n) / 6} multiplications and divisions; one iterative sweep needs n² = ${n * n}.` : null;
}
