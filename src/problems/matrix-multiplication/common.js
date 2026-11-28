// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the matrix multiplication page: grids for the trace and
// small matrix utilities.

export const dims = (M) => [M.length, M.length ? M[0].length : 0];

export function grid(title, cells, marks = {}) {
  return { title, cells, marks, rows: cells.map((_, i) => i + 1), cols: (cells[0] ?? []).map((_, j) => j + 1) };
}

export const zeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));

/** Marks for a whole block (rows r0..r0+size−1, columns c0..c0+size−1). */
export function blockMarks(r0, c0, size, cls, limitR = Infinity, limitC = Infinity) {
  const m = {};
  for (let i = r0; i < Math.min(r0 + size, limitR); i++) for (let j = c0; j < Math.min(c0 + size, limitC); j++) m[`${i},${j}`] = cls;
  return m;
}

export const nextPow2 = (n) => (n <= 1 ? 1 : 2 ** Math.ceil(Math.log2(n)));
