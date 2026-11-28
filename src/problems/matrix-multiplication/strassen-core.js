// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Strassen's recursion, shared by the pure version (recurse down to 1 × 1)
// and the hybrid (switch to the triple loop at a cutoff size). Matrices are
// padded with zeros to the next power of two; padded zeros are multiplied
// like any other number, which is the real cost of padding.
import { createTrace } from '../../lib/trace.js';
import { dims, grid, zeros, blockMarks, nextPow2 } from './common.js';

// Which quadrants of A and B each product uses: [row, col] of the half.
const Q = { 11: [0, 0], 12: [0, 1], 21: [1, 0], 22: [1, 1] };
export const PRODUCTS = [
  { name: 'M1', text: '(A11 + A22)(B11 + B22)', a: [11, 22], b: [11, 22] },
  { name: 'M2', text: '(A21 + A22) B11', a: [21, 22], b: [11] },
  { name: 'M3', text: 'A11 (B12 − B22)', a: [11], b: [12, 22] },
  { name: 'M4', text: 'A22 (B21 − B11)', a: [22], b: [21, 11] },
  { name: 'M5', text: '(A11 + A12) B22', a: [11, 12], b: [22] },
  { name: 'M6', text: '(A21 − A11)(B11 + B12)', a: [21, 11], b: [11, 12] },
  { name: 'M7', text: '(A12 − A22)(B21 + B22)', a: [12, 22], b: [21, 22] },
];

/**
 * lines: { pad, base, split, product, combine, done }.
 * cutoff: blocks of this size or smaller use the triple loop.
 */
export function strassen({ A, B }, { cutoff, lines }) {
  const [x, y] = dims(A);
  const z = B.length ? B[0].length : 0;
  const trace = createTrace(1500);
  const ops = { mul: 0, add: 0 };
  const N = x && y && z ? nextPow2(Math.max(x, y, z)) : 0;
  const pad = (M, r, c) => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i < r && j < c ? M[i][j] : 0)));
  const PA = pad(A, x, y);
  const PB = pad(B, y, z);
  const vars = () => ({ multiplications: ops.mul, additions: ops.add });
  if (N && (N !== x || N !== y || N !== z)) trace.push({ line: lines.pad, grids: [grid(`A padded to ${N} × ${N}`, PA, blockMarks(0, 0, N, 'muted', N, N)), grid(`B padded to ${N} × ${N}`, PB)], vars: vars(), note: `Pad both matrices with zeros to ${N} × ${N}, the next power of two.` });

  const add = (P, R, sign = 1) => P.map((row, i) => row.map((v, j) => (ops.add++, v + sign * R[i][j])));
  const sub = (P, R) => add(P, R, -1);
  const quad = (M, q) => {
    const h = M.length / 2;
    const [r, c] = Q[q];
    return M.slice(r * h, r * h + h).map((row) => row.slice(c * h, c * h + h));
  };
  const base = (P, R) => {
    const n = P.length;
    const C = zeros(n, n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let k = 0; k < n; k++) {
          s += P[i][k] * R[k][j];
          ops.mul++;
          if (k > 0) ops.add++;
        }
        C[i][j] = s;
      }
    return C;
  };

  function mult(P, R, depth, path) {
    const n = P.length;
    if (n <= cutoff) return base(P, R);
    const h = n / 2;
    const [A11, A12, A21, A22] = [11, 12, 21, 22].map((q) => quad(P, q));
    const [B11, B12, B21, B22] = [11, 12, 21, 22].map((q) => quad(R, q));
    if (depth === 0) trace.push({ line: lines.split, grids: [grid('A', P, quadrantMarks(n)), grid('B', R, quadrantMarks(n))], vars: vars(), note: `Split A and B into four ${h} × ${h} blocks each.` });
    const operands = {
      M1: () => [add(A11, A22), add(B11, B22)],
      M2: () => [add(A21, A22), B11],
      M3: () => [A11, sub(B12, B22)],
      M4: () => [A22, sub(B21, B11)],
      M5: () => [add(A11, A12), B22],
      M6: () => [sub(A21, A11), add(B11, B12)],
      M7: () => [sub(A12, A22), add(B21, B22)],
    };
    const M = {};
    for (const p of PRODUCTS) {
      const [L, Rr] = operands[p.name]();
      M[p.name] = mult(L, Rr, depth + 1, `${path}${p.name}`);
      if (depth <= 1 && n >= 2) {
        const mA = {};
        const mB = {};
        for (const q of p.a) Object.assign(mA, blockMarks(Q[q][0] * h, Q[q][1] * h, h, 'accent'));
        for (const q of p.b) Object.assign(mB, blockMarks(Q[q][0] * h, Q[q][1] * h, h, 'accent'));
        trace.push({
          line: lines.product,
          grids: [grid(depth ? `A block (${path})` : 'A', P, mA), grid(depth ? `B block (${path})` : 'B', R, mB), grid(`${path}${p.name} = ${p.text}`, M[p.name], blockMarks(0, 0, h, 'hot'))],
          table: depth === 0 ? productTable(p.name) : undefined,
          vars: vars(),
          note: `${depth ? `Inside ${path.slice(0, -1)}: ` : ''}${p.name} = ${p.text}, one recursive multiplication of ${h} × ${h} blocks.`,
        });
      }
    }
    const C11 = add(sub(add(M.M1, M.M4), M.M5), M.M7);
    const C12 = add(M.M3, M.M5);
    const C21 = add(M.M2, M.M4);
    const C22 = add(add(sub(M.M1, M.M2), M.M3), M.M6);
    const C = zeros(n, n);
    for (let i = 0; i < h; i++)
      for (let j = 0; j < h; j++) {
        C[i][j] = C11[i][j];
        C[i][j + h] = C12[i][j];
        C[i + h][j] = C21[i][j];
        C[i + h][j + h] = C22[i][j];
      }
    if (depth === 0) trace.push({ line: lines.combine, grids: [grid('A', P), grid('B', R), grid('C', C, quadrantMarks(n))], table: productTable(null), vars: vars(), note: 'Combine: C11 = M1 + M4 − M5 + M7, C12 = M3 + M5, C21 = M2 + M4, C22 = M1 − M2 + M3 + M6.' });
    return C;
  }

  const full = N ? mult(PA, PB, 0, '') : [];
  const C = full.slice(0, x).map((row) => row.slice(0, z));
  if (!N) for (let i = 0; i < x; i++) C.push(new Array(z).fill(0));
  return {
    C,
    paddedTo: N,
    summary: { Multiplications: ops.mul, Additions: ops.add, 'All operations': ops.mul + ops.add, 'Padded size': N },
    trace: trace.finish({ line: lines.done, grids: [grid('A', A), grid('B', B), grid('C = A × B', C)], vars: vars(), note: N ? `Done: ${ops.mul} multiplications and ${ops.add} additions and subtractions${N !== x || N !== y || N !== z ? `, on matrices padded to ${N} × ${N}` : ''}.` : 'Nothing to multiply.' }),
  };
}

function quadrantMarks(n) {
  const h = n / 2;
  return { ...blockMarks(0, h, h, 'muted'), ...blockMarks(h, 0, h, 'muted') };
}

function productTable(current) {
  return {
    title: 'The seven products',
    rows: PRODUCTS.map((p) => p.name),
    cols: ['formula'],
    cells: PRODUCTS.map((p) => [p.text]),
    marks: current ? { [`${PRODUCTS.findIndex((p) => p.name === current)},0`]: 'hot' } : {},
  };
}
