// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The matrix multiplication problem's code: algorithms (display order),
// input kind, example inputs and checks.
import * as naive from './naive.js';
import * as strassen from './strassen.js';
import * as strassenHybrid from './strassen-hybrid.js';
import { dims } from './common.js';
import { randomMatrix } from './presets.js';

export const algorithms = [naive, strassen, strassenHybrid];

export { presets } from './presets.js';

export const kind = 'grid';
export const defaults = ['naive', 'strassen'];

const MAX = 16;
let seed = 50;

export const options = {
  fields: [
    { key: 'A', label: 'A (one row per line)', type: 'matrix', rows: 5 },
    { key: 'B', label: 'B (one row per line)', type: 'matrix', rows: 5 },
  ],
  validate({ A, B }) {
    for (const [name, M] of [['A', A], ['B', B]]) {
      if (M.length > MAX || M.some((r) => r.length > MAX)) return `${name}: at most ${MAX} rows and ${MAX} columns.`;
      if (M.some((r) => r.length !== M[0].length)) return `${name}: every row needs the same number of entries.`;
    }
    if (A.length && B.length && A[0].length !== B.length) return `A has ${A[0].length} columns, so B needs ${A[0].length} rows (it has ${B.length}).`;
    if (!A.length !== !B.length) return 'Give both matrices, or neither.';
    return null;
  },
  generators: [
    ['Random 4 × 4', () => ({ A: randomMatrix(4, 4, seed++), B: randomMatrix(4, 4, seed++) })],
    ['Random 8 × 8', () => ({ A: randomMatrix(8, 8, seed++), B: randomMatrix(8, 8, seed++) })],
  ],
  hint: 'A must have as many columns as B has rows. Orange marks the cell being computed; blue marks the row and column (or the blocks) it uses.',
};

export const edgeCases = () => [
  { name: 'empty', input: { A: [], B: [] } },
  { name: '1 × 1', input: { A: [[3]], B: [[-2]] } },
  { name: 'row times column', input: { A: [[1, 2, 3]], B: [[4], [5], [6]] } },
  { name: 'column times row', input: { A: [[1], [2]], B: [[3, 4, 5]] } },
];

export function product(A, B) {
  const [x, y] = dims(A);
  const z = B.length ? B[0].length : 0;
  return Array.from({ length: x }, (_, i) => Array.from({ length: z }, (_, j) => {
    let s = 0;
    for (let k = 0; k < y; k++) s += A[i][k] * B[k][j];
    return s;
  }));
}

/** C must be A × B, entry by entry (with a small tolerance for decimals). */
export function validate({ A, B }, res) {
  const want = product(A, B);
  const C = res.C;
  if (!Array.isArray(C) || C.length !== want.length) return `C must have ${want.length} rows`;
  for (let i = 0; i < want.length; i++) {
    if (C[i].length !== want[i].length) return `row ${i + 1} of C must have ${want[i].length} entries`;
    for (let j = 0; j < want[i].length; j++) if (Math.abs(C[i][j] - want[i][j]) > 1e-9 * Math.max(1, Math.abs(want[i][j]))) return `C[${i + 1}][${j + 1}] is ${C[i][j]}, should be ${want[i][j]}`;
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong product' } : { ok: true, text: 'Correct' };
}

export function resultsNote({ A, B }) {
  const [x, y] = dims(A);
  const z = B.length ? B[0].length : 0;
  if (!x) return null;
  const n = 2 ** Math.ceil(Math.log2(Math.max(x, y, z, 1)));
  return `${x} × ${y} times ${y} × ${z}. The triple loop needs x·y·z = ${x * y * z} multiplications; pure Strassen on ${n} × ${n} needs 7^log₂${n} = ${7 ** Math.log2(n)}.`;
}
