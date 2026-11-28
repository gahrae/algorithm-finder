// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { dims, grid, zeros } from './common.js';

export const meta = { id: 'naive', name: 'Standard triple loop' };

export const pseudocode = [
  'for i ← 1 to rows of A:',
  '    for j ← 1 to columns of B:',
  '        C[i][j] ← Σ_k A[i][k] × B[k][j]   (one multiplication per k)',
  'return C',
];

/** Row of A times column of B, for every cell of C: x·y·z multiplications. */
export function solve({ A, B }) {
  const [x, y] = dims(A);
  const z = B.length ? B[0].length : 0;
  const C = zeros(x, z);
  const trace = createTrace(1500);
  let mul = 0;
  let add = 0;
  for (let i = 0; i < x; i++) {
    for (let j = 0; j < z; j++) {
      let s = 0;
      for (let k = 0; k < y; k++) {
        s += A[i][k] * B[k][j];
        mul++;
        if (k > 0) add++;
      }
      C[i][j] = s;
      const aMarks = Object.fromEntries(A[i].map((_, k) => [`${i},${k}`, 'accent']));
      const bMarks = Object.fromEntries(B.map((_, k) => [`${k},${j}`, 'accent']));
      trace.push({ line: 3, grids: [grid('A', A, aMarks), grid('B', B, bMarks), grid('C = A × B', C, { [`${i},${j}`]: 'hot' })], vars: { multiplications: mul, additions: add }, note: `C[${i + 1}][${j + 1}] = row ${i + 1} of A · column ${j + 1} of B = ${s}.` });
    }
  }
  return {
    C,
    summary: { Multiplications: mul, Additions: add, 'All operations': mul + add },
    trace: trace.finish({ line: 4, grids: [grid('A', A), grid('B', B), grid('C = A × B', C)], vars: { multiplications: mul, additions: add }, note: x * z ? `Done: ${mul} multiplications and ${add} additions.` : 'Nothing to multiply.' }),
  };
}
