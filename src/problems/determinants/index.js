// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The determinants and permanents problem's code: algorithms (display
// order), input kind, example inputs and checks. Two algorithms compute the
// determinant and two the permanent; each answer says which it is.
import * as cofactor from './cofactor.js';
import * as elimination from './elimination.js';
import * as permanentBrute from './permanent-brute-force.js';
import * as ryser from './ryser.js';
import { randomMatrix } from './presets.js';
import { fmt } from './common.js';

export const algorithms = [cofactor, elimination, permanentBrute, ryser];

export { presets } from './presets.js';

export const kind = 'grid';
export const defaults = ['cofactor', 'elimination'];

let seed = 40;
export const options = {
  fields: [{ key: 'matrix', label: 'Matrix (one row per line)', type: 'matrix', rows: 6 }],
  validate({ matrix }) {
    if (matrix.length > 12) return 'At most 12 rows.';
    if (matrix.some((r) => r.length !== matrix.length)) return `The matrix must be square: ${matrix.length} rows of ${matrix.length} numbers.`;
    return null;
  },
  generators: [
    ['Random 4 × 4', () => ({ matrix: randomMatrix(4, seed++) })],
    ['Random 7 × 7', () => ({ matrix: randomMatrix(7, seed++) })],
  ],
  hint: 'Edit the square matrix. The first two algorithms compute the determinant, the last two the permanent.',
};

export const edgeCases = () => [
  { name: 'empty', input: { matrix: [] } },
  { name: '1 × 1', input: { matrix: [[-3]] } },
  { name: '2 × 2', input: { matrix: [[1, 2], [3, 4]] } },
  { name: 'all zeros', input: { matrix: [[0, 0], [0, 0]] } },
];

/** Reference determinant: elimination with partial pivoting, written independently. */
export function referenceDeterminant(A) {
  const M = A.map((r) => [...r]);
  const n = M.length;
  let det = 1;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (M[p][k] === 0) return 0;
    if (p !== k) {
      [M[p], M[k]] = [M[k], M[p]];
      det = -det;
    }
    det *= M[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j < n; j++) M[i][j] -= f * M[k][j];
    }
  }
  return det;
}

/** Reference permanent: expansion along the first row with memoised column sets. */
export function referencePermanent(A) {
  const n = A.length;
  const memo = new Map();
  const per = (row, mask) => {
    if (row === n) return 1;
    if (memo.has(mask)) return memo.get(mask);
    let s = 0;
    for (let c = 0; c < n; c++) if (!(mask & (1 << c)) && A[row][c] !== 0) s += A[row][c] * per(row + 1, mask | (1 << c));
    memo.set(mask, s);
    return s;
  };
  return per(0, 0);
}

const close = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b));

export function validate({ matrix }, res) {
  if (typeof res.value !== 'number' || !Number.isFinite(res.value)) return 'the answer must be a finite number';
  if (res.quantity === 'determinant') return close(res.value, referenceDeterminant(matrix)) ? null : `determinant ${res.value}, expected ${referenceDeterminant(matrix)}`;
  if (res.quantity === 'permanent') return close(res.value, referencePermanent(matrix)) ? null : `permanent ${res.value}, expected ${referencePermanent(matrix)}`;
  return 'the answer must say whether it is a determinant or a permanent';
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: `Correct ${res.quantity}` };
}

export function resultsNote({ matrix }) {
  const n = matrix.length;
  if (!n) return null;
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return `${n} × ${n}: determinant ${fmt(referenceDeterminant(matrix))}, permanent ${fmt(referencePermanent(matrix))}. There are n! = ${f.toLocaleString()} permutations and 2ⁿ − 1 = ${(2 ** n - 1).toLocaleString()} non-empty column subsets.`;
}
