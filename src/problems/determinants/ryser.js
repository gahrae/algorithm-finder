// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fmt, grid } from './common.js';

export const meta = { id: 'ryser', name: "Ryser's formula" };

export const MAX_N = 20;

export const pseudocode = [
  'total ← 0; rowSum[i] ← 0 for every row i',
  'for each non-empty set S of columns, in Gray code order (one column in or out per step):',
  '    add or subtract that column to every rowSum[i]',
  '    total ← total + (−1)^|S| × rowSum[1] × rowSum[2] × … × rowSum[n]',
  'return (−1)^n × total',
];

/**
 * Inclusion–exclusion over column subsets. Visiting the subsets in Gray code
 * order changes one column at a time, so updating the row sums costs n
 * additions per subset.
 */
export function solve({ matrix }) {
  const n = matrix.length;
  const trace = createTrace(600);
  if (n > MAX_N) return { error: `Limited to ${MAX_N} × ${MAX_N} here (2^${n} subsets).` };
  let mul = 0;
  let add = 0;
  let total = 0;
  const rowSum = new Array(n).fill(0);
  const inS = new Array(n).fill(false);
  let size = 0;
  for (let g = 1; g < 2 ** n; g++) {
    // Gray code: the column that changes is the lowest set bit of g.
    const j = Math.log2(g & -g);
    inS[j] = !inS[j];
    size += inS[j] ? 1 : -1;
    for (let i = 0; i < n; i++) {
      rowSum[i] += inS[j] ? matrix[i][j] : -matrix[i][j];
      add++;
    }
    let prod = rowSum[0];
    for (let i = 1; i < n; i++) {
      prod *= rowSum[i];
      mul++;
    }
    total += size % 2 ? -prod : prod;
    add++;
    const marks = {};
    for (let i = 0; i < n; i++) for (let c = 0; c < n; c++) if (inS[c]) marks[`${i},${c}`] = c === j ? 'hot' : 'accent';
    trace.push({
      line: 4,
      grids: [grid('Matrix (columns in S highlighted)', matrix, marks)],
      table: { title: 'Row sums over S', rows: ['row sum'], cols: rowSum.map((_, i) => `row ${i + 1}`), cells: [rowSum.map(fmt)] },
      vars: { '|S|': size, multiplications: mul, total: fmt(total) },
      note: `Column ${j + 1} ${inS[j] ? 'joins' : 'leaves'} S. Product of row sums ${fmt(prod)}, counted with sign ${size % 2 ? '−' : '+'}.`,
    });
  }
  const value = n ? (n % 2 ? -total : total) : 1;
  return {
    quantity: 'permanent',
    value,
    summary: { Permanent: fmt(value), Multiplications: mul, Additions: add },
    trace: trace.finish({ line: 5, grids: [grid('Matrix', matrix)], vars: { subsets: n ? 2 ** n - 1 : 0, multiplications: mul }, note: n ? `perm = ${fmt(value)}, from ${(2 ** n - 1).toLocaleString()} column subsets.` : 'The permanent of the empty matrix is 1 by convention.' }),
  };
}
