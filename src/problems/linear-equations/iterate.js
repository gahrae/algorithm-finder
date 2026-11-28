// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared loop for the two iterative methods. Each sweep updates every x[i]
// from equation i; Gauss–Seidel uses new values as soon as they exist,
// Jacobi only uses the previous sweep's values.
import { createTrace } from '../../lib/trace.js';
import { augmented, copySystem, fmt, summaryFor } from './common.js';

export const MAX_SWEEPS = 200;
export const TOLERANCE = 1e-10;
const BLOW_UP = 1e12;

/** lines: { start, sweep, update, test, done } pseudocode line numbers. */
export function iterate(input, { inPlace, lines }) {
  const { A, b } = copySystem(input);
  const n = A.length;
  const trace = createTrace(1500);
  let mul = 0;
  const zero = A.findIndex((row, i) => row[i] === 0);
  if (zero >= 0) {
    trace.push({ line: lines.start, grids: [augmented(A, b, { [`${zero},${zero}`]: 'bad' })], note: `A[${zero + 1}][${zero + 1}] is 0, so equation ${zero + 1} cannot be solved for x${zero + 1}.` });
    return { error: `A zero on the diagonal (row ${zero + 1}): this method divides by A[i][i]. Reorder the equations first.`, trace: trace.finish({ line: lines.start, note: 'Stopped: zero on the diagonal.' }) };
  }
  let x = new Array(n).fill(0);
  const history = [];
  const table = () => ({
    title: `Iterates (last ${Math.min(10, history.length)} of ${history.length})`,
    cols: [...Array.from({ length: n }, (_, j) => `x${j + 1}`), 'largest change'],
    rows: history.slice(-10).map((h) => `sweep ${h.k}`),
    cells: history.slice(-10).map((h) => [...h.x.map(fmt), fmt(h.change)]),
  });
  trace.push({ line: lines.start, grids: [augmented(A, b)], note: 'Start from x = 0.', list: x.map((v, j) => `x${j + 1} = 0`), listTitle: 'x' });
  let converged = false;
  let diverged = false;
  let k = 0;
  while (n && k < MAX_SWEEPS) {
    k++;
    const old = [...x];
    const next = inPlace ? x : [...x];
    for (let i = 0; i < n; i++) {
      let s = b[i];
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        s -= A[i][j] * (inPlace ? next[j] : old[j]);
        mul++;
      }
      next[i] = s / A[i][i];
      mul++;
      if (k <= 3 && n <= 6) trace.push({ line: lines.update, grids: [augmented(A, b, Object.fromEntries(A[i].map((_, j) => [`${i},${j}`, j === i ? 'hot' : 'accent'])))], list: next.map((v, j) => ({ text: `x${j + 1} = ${fmt(v)}`, cls: j === i ? 'hot' : inPlace && j < i ? 'good' : undefined })), listTitle: inPlace ? 'x (updated in place)' : 'new x', vars: { sweep: k, multiplications: mul }, note: `Solve equation ${i + 1} for x${i + 1} using ${inPlace ? 'the newest values of the others' : "the previous sweep's values"}.` });
    }
    x = next;
    const change = Math.max(...x.map((v, i) => Math.abs(v - old[i])));
    history.push({ k, x: [...x], change });
    const size = Math.max(1, ...x.map(Math.abs));
    if (!x.every(Number.isFinite) || size > BLOW_UP) diverged = true;
    else if (change <= TOLERANCE * size) converged = true;
    trace.push({ line: lines.test, grids: [augmented(A, b)], table: table(), vars: { sweep: k, multiplications: mul }, note: converged ? `Largest change ${fmt(change)}: converged.` : diverged ? 'The values are blowing up: the method diverges on this matrix.' : `Sweep ${k} done; largest change ${fmt(change)}.` });
    if (converged || diverged) break;
  }
  if (!n) converged = true;
  if (!converged && !diverged && history.length > 1 && history.at(-1).change > history[0].change) diverged = true;
  const status = converged ? 'converged' : diverged ? 'diverged' : `no convergence in ${MAX_SWEEPS} sweeps`;
  return {
    x,
    converged,
    summary: summaryFor(A, b, x, { Sweeps: k, 'Multiplications and divisions': mul, Status: status }),
    trace: trace.finish({ line: lines.done, grids: [augmented(A, b)], table: n ? table() : undefined, list: x.map((v, j) => ({ text: `x${j + 1} = ${fmt(v)}`, cls: converged ? 'good' : 'bad' })), listTitle: 'x', vars: { sweeps: k, multiplications: mul }, note: n ? `${status[0].toUpperCase()}${status.slice(1)} after ${k} sweep${k === 1 ? '' : 's'}.` : 'An empty system has the empty solution.' }),
  };
}
