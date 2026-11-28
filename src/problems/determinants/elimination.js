// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fmt, grid } from './common.js';

export const meta = { id: 'elimination', name: 'Gaussian elimination' };

export const pseudocode = [
  'sign ← 1',
  'for k ← 1 to n:',
  '    swap the row with the largest |M[i][k]| (i ≥ k) into row k; if it moved, sign ← −sign',
  '    if M[k][k] = 0: return 0',
  '    for each row i below k with M[i][k] ≠ 0: row i ← row i − (M[i][k] / M[k][k]) × row k',
  'return sign × M[1][1] × M[2][2] × … × M[n][n]',
];

/** Reduce to triangular form; the determinant is the signed product of the diagonal. */
export function solve({ matrix }) {
  const M = matrix.map((r) => [...r]);
  const n = M.length;
  const trace = createTrace(1500);
  const scale = Math.max(1, ...M.flat().map(Math.abs));
  let mul = 0;
  let sign = 1;
  const done = {};
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (p !== k) {
      [M[p], M[k]] = [M[k], M[p]];
      sign = -sign;
      trace.push({ line: 3, grids: [grid('Matrix', M, { ...done, [`${k},${k}`]: 'hot' })], vars: { sign, multiplications: mul }, note: `Swap rows ${k + 1} and ${p + 1}: the determinant changes sign.` });
    }
    if (Math.abs(M[k][k]) <= 1e-12 * scale) {
      trace.push({ line: 4, grids: [grid('Matrix', M, { ...done, [`${k},${k}`]: 'bad' })], vars: { sign, multiplications: mul }, note: `Column ${k + 1} has no non-zero pivot: the determinant is 0.` });
      return { quantity: 'determinant', value: 0, summary: { Determinant: 0, Multiplications: mul }, trace: trace.finish({ line: 4, grids: [grid('Matrix', M, { [`${k},${k}`]: 'bad' })], vars: { multiplications: mul }, note: 'det = 0: the matrix is singular.' }) };
    }
    for (let i = k + 1; i < n; i++) {
      if (M[i][k] === 0) continue; // already zero: nothing to subtract
      const f = M[i][k] / M[k][k];
      mul++;
      for (let j = k + 1; j < n; j++) {
        M[i][j] -= f * M[k][j];
        mul++;
      }
      M[i][k] = 0;
      done[`${i},${k}`] = 'done';
    }
    if (k < n - 1) trace.push({ line: 5, grids: [grid('Matrix', M, { ...done, [`${k},${k}`]: 'hot' })], vars: { sign, multiplications: mul }, note: `Pivot ${fmt(M[k][k])}: column ${k + 1} cleared below the diagonal.` });
  }
  let value = sign;
  for (let k = 0; k < n; k++) {
    value *= M[k][k];
    if (k > 0) mul++;
  }
  const diag = Object.fromEntries(M.map((_, k) => [`${k},${k}`, 'good']));
  return {
    quantity: 'determinant',
    value,
    summary: { Determinant: fmt(value), Multiplications: mul },
    trace: trace.finish({ line: 6, grids: [grid('Triangular form', M, { ...done, ...diag })], vars: { sign, multiplications: mul }, note: n ? `det = ${sign < 0 ? '−' : ''}(${M.map((r, k) => fmt(r[k])).join(' × ')}) = ${fmt(value)}.` : 'The determinant of the empty matrix is 1 by convention.' }),
  };
}
