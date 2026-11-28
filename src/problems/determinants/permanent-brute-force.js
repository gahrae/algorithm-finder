// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fmt, grid } from './common.js';

export const meta = { id: 'permanent-brute-force', name: 'Permanent by trying every permutation' };

export const MAX_N = 9;

export const pseudocode = [
  'total ← 0',
  'for every permutation σ of 1 … n:',
  '    total ← total + M[1][σ(1)] × M[2][σ(2)] × … × M[n][σ(n)]',
  'return total',
];

/** The definition of the permanent: n! products of n entries, one from each row and column. */
export function solve({ matrix }) {
  const n = matrix.length;
  const trace = createTrace(400);
  if (n > MAX_N) return { error: `Limited to ${MAX_N} × ${MAX_N}: ${n} × ${n} has ${factorial(n).toLocaleString()} permutations.` };
  let mul = 0;
  let add = 0;
  let total = 0;
  let count = 0;
  const sigma = [];
  const used = new Array(n).fill(false);
  function visit(row) {
    if (row === n) {
      let prod = matrix[0][sigma[0]];
      for (let r = 1; r < n; r++) {
        prod *= matrix[r][sigma[r]];
        mul++;
      }
      if (count > 0) add++;
      total += prod;
      count++;
      const marks = Object.fromEntries(sigma.map((c, r) => [`${r},${c}`, prod === 0 ? 'muted' : 'hot']));
      trace.push({ line: 3, grids: [grid('Matrix', matrix, marks)], vars: { permutations: count, multiplications: mul, total: fmt(total) }, note: `σ = (${sigma.map((c) => c + 1).join(', ')}): product ${fmt(prod)}, running total ${fmt(total)}.` });
      return;
    }
    for (let c = 0; c < n; c++) {
      if (used[c]) continue;
      used[c] = true;
      sigma.push(c);
      visit(row + 1);
      sigma.pop();
      used[c] = false;
    }
  }
  if (n) visit(0);
  else total = 1;
  return {
    quantity: 'permanent',
    value: total,
    summary: { Permanent: fmt(total), Multiplications: mul, Additions: add },
    trace: trace.finish({ line: 4, grids: [grid('Matrix', matrix)], vars: { permutations: count, multiplications: mul }, note: n ? `perm = ${fmt(total)}, summed over ${count.toLocaleString()} permutations.` : 'The permanent of the empty matrix is 1 by convention.' }),
  };
}

function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}
