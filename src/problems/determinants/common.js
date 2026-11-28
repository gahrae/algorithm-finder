// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the determinants and permanents page.

/** A number rounded for display (6 significant digits). */
export function fmt(v) {
  if (!Number.isFinite(v)) return String(v);
  if (Math.abs(v) < 1e-9) return 0;
  return Number(v.toPrecision(6));
}

export function grid(title, M, marks = {}) {
  return { title, cells: M.map((r) => r.map(fmt)), marks, rows: M.map((_, i) => i + 1), cols: (M[0] ?? []).map((_, j) => j + 1) };
}

/** The matrix with row r and column c removed. */
export const minor = (M, r, c) => M.filter((_, i) => i !== r).map((row) => row.filter((_, j) => j !== c));
