// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the linear equations page: number formatting, drawing
// the augmented matrix [A | b], and measuring how well x solves Ax = b.

/** A number rounded for display (4 significant digits, tiny values as 0). */
export function fmt(v) {
  if (!Number.isFinite(v)) return String(v);
  if (v === 0) return 0;
  if (Math.abs(v) < 1e-12) return Number(v.toPrecision(2));
  return Number(v.toPrecision(4));
}

/** The augmented matrix as a grid for the trace, with optional marks. */
export function augmented(A, b, marks = {}, title = 'Augmented matrix [A | b]') {
  const n = A.length;
  return {
    title,
    cols: [...Array.from({ length: n }, (_, j) => `x${j + 1}`), 'b'],
    rows: Array.from({ length: n }, (_, i) => `row ${i + 1}`),
    cells: A.map((row, i) => [...row.map(fmt), fmt(b[i])]),
    marks,
  };
}

/** Largest |(Ax − b)_i|. */
export function residual(A, b, x) {
  let worst = 0;
  for (let i = 0; i < A.length; i++) {
    let s = -b[i];
    for (let j = 0; j < A.length; j++) s += A[i][j] * x[j];
    worst = Math.max(worst, Math.abs(s));
  }
  return worst;
}

/** Copies of A and b as plain number arrays. */
export function copySystem({ matrix, b }) {
  return { A: (matrix ?? []).map((r) => [...r]), b: [...(b ?? [])] };
}

export function summaryFor(A, b, x, extra = {}) {
  return { ...extra, 'Largest residual |Ax − b|': x ? fmt(residual(A, b, x)) : '–' };
}
