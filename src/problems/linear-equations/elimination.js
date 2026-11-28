// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Gaussian elimination shared by the two direct methods: forward elimination
// to upper triangular form, then back substitution. `pivoting` chooses
// whether rows are swapped to bring the largest entry into the pivot spot.
import { createTrace } from '../../lib/trace.js';
import { augmented, copySystem, fmt, summaryFor } from './common.js';

const EPS = 1e-12;

/**
 * lines: pseudocode line numbers for { pivot, pick (zero check), swap, factor, back, done }.
 * Returns { x } or { singular: true } or { error } (zero pivot without pivoting).
 */
export function eliminate(input, { pivoting, lines }) {
  const { A, b } = copySystem(input);
  const orig = copySystem(input);
  const n = A.length;
  const trace = createTrace(1500);
  const ops = { mul: 0, swaps: 0 };
  const scale = Math.max(1, ...A.flat().map(Math.abs));
  const done = {};
  const stats = () => ({ 'multiplications and divisions': ops.mul, 'row swaps': ops.swaps });
  const summary = (x) => summaryFor(orig.A, orig.b, x, { 'Multiplications and divisions': ops.mul, 'Row swaps': ops.swaps });

  for (let k = 0; k < n; k++) {
    let p = k;
    if (pivoting) for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (p !== k) {
      [A[p], A[k]] = [A[k], A[p]];
      [b[p], b[k]] = [b[k], b[p]];
      ops.swaps++;
      trace.push({ line: lines.swap, grids: [augmented(A, b, { ...done, [`${k},${k}`]: 'hot', [`${p},${k}`]: 'accent' })], vars: stats(), note: `Swap rows ${k + 1} and ${p + 1} so the largest entry in column ${k + 1}, ${fmt(A[k][k])}, becomes the pivot.` });
    }
    if (pivoting ? Math.abs(A[k][k]) <= EPS * scale : A[k][k] === 0) {
      if (!pivoting) {
        trace.push({ line: lines.pick, grids: [augmented(A, b, { ...done, [`${k},${k}`]: 'bad' })], vars: stats(), note: `The pivot in column ${k + 1} is zero and this version never swaps rows, so it cannot go on.` });
        return { error: `Zero pivot in column ${k + 1}. Without row swaps, elimination stops here.`, summary: summary(null), trace: trace.finish({ line: lines.pick, grids: [augmented(A, b, { [`${k},${k}`]: 'bad' })], note: 'Stopped at a zero pivot.' }) };
      }
      trace.push({ line: lines.pick, grids: [augmented(A, b, { ...done, [`${k},${k}`]: 'bad' })], vars: stats(), note: `Every entry left in column ${k + 1} is zero: the matrix is singular.` });
      return { singular: true, summary: { ...summary(null), Answer: 'singular' }, trace: trace.finish({ line: lines.done, grids: [augmented(A, b, { [`${k},${k}`]: 'bad' })], note: 'No unique solution: the matrix is singular (its rows are linearly dependent).' }) };
    }
    trace.push({ line: lines.pivot, grids: [augmented(A, b, { ...done, [`${k},${k}`]: 'hot' })], vars: stats(), note: `Pivot ${fmt(A[k][k])} in column ${k + 1}. Clear the entries below it.` });
    for (let i = k + 1; i < n; i++) {
      const f = A[i][k] / A[k][k];
      ops.mul++;
      for (let j = k + 1; j < n; j++) {
        A[i][j] -= f * A[k][j];
        ops.mul++;
      }
      b[i] -= f * b[k];
      ops.mul++;
      A[i][k] = 0;
      done[`${i},${k}`] = 'done';
      const marks = { ...done, [`${k},${k}`]: 'hot' };
      for (let j = k + 1; j <= n; j++) marks[`${i},${j}`] = 'accent';
      trace.push({ line: lines.factor, grids: [augmented(A, b, marks)], vars: stats(), note: `Row ${i + 1} −= ${fmt(f)} × row ${k + 1}.` });
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) {
      s -= A[i][j] * x[j];
      ops.mul++;
    }
    x[i] = s / A[i][i];
    ops.mul++;
    trace.push({ line: lines.back, grids: [augmented(A, b, { ...done, [`${i},${i}`]: 'good' })], list: x.map((v, j) => ({ text: j >= i ? `x${j + 1} = ${fmt(v)}` : `x${j + 1} = ?`, cls: j === i ? 'hot' : j > i ? 'good' : 'muted' })), listTitle: 'Solution', vars: stats(), note: `x${i + 1} = ${fmt(x[i])}, from row ${i + 1} and the values already found.` });
  }
  return {
    x,
    summary: summary(x),
    trace: trace.finish({ line: lines.done, grids: [augmented(A, b, done)], list: x.map((v, j) => ({ text: `x${j + 1} = ${fmt(v)}`, cls: 'good' })), listTitle: 'Solution', vars: stats(), note: n ? `Solved with ${ops.mul} multiplications and divisions.` : 'An empty system has the empty solution.' }),
  };
}
