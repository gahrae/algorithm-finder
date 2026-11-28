// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the shape similarity page. The input is one list of
// points: the first half (rounded up) is curve A, the rest is curve B, each
// taken in order. Algorithms work on point indices into the original list,
// so a trace can draw links between them.
import { createPointsView } from '../../viz/points-view.js';

/** Split the input into curve A (first ceil(n/2) points) and curve B (the rest). */
export function splitCurves(points) {
  const k = Math.ceil(points.length / 2);
  const ia = points.map((_, i) => i).slice(0, k);
  const ib = points.map((_, i) => i).slice(k);
  return { A: ia.map((i) => points[i]), B: ib.map((i) => points[i]), ia, ib };
}

export const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

export const fmt = (x) => (x === null || x === undefined ? '–' : Math.round(x * 10) / 10);

/** A line shape between two points, for traces. */
export const link = (p, q, cls) => ({ type: 'line', x1: p.x, y1: p.y, x2: q.x, y2: q.y, cls });

/** Exact directed Hausdorff distance between vertex lists, by definition. */
export function directedHausdorff(A, B) {
  let h = 0;
  for (const a of A) {
    let m = Infinity;
    for (const b of B) m = Math.min(m, dist(a, b));
    h = Math.max(h, m);
  }
  return h;
}

/** Check that a coupling (list of [i, j] positions in A and B) is valid. */
export function couplingProblem(coupling, n, m) {
  if (!Array.isArray(coupling) || !coupling.length) return 'no coupling returned';
  const [i0, j0] = coupling[0];
  const [i1, j1] = coupling[coupling.length - 1];
  if (i0 !== 0 || j0 !== 0) return 'coupling must start with the first points of both curves';
  if (i1 !== n - 1 || j1 !== m - 1) return 'coupling must end with the last points of both curves';
  for (let k = 1; k < coupling.length; k++) {
    const di = coupling[k][0] - coupling[k - 1][0];
    const dj = coupling[k][1] - coupling[k - 1][1];
    if (di < 0 || dj < 0 || di > 1 || dj > 1 || di + dj === 0) return 'each coupling step must advance one or both curves by one point';
  }
  return null;
}

/** Walk back through a DP table to recover the optimal coupling. */
export function backtrack(table, n, m) {
  const path = [[n - 1, m - 1]];
  let i = n - 1;
  let j = m - 1;
  while (i > 0 || j > 0) {
    if (i === 0) j--;
    else if (j === 0) i--;
    else {
      const diag = table[i - 1][j - 1];
      const up = table[i - 1][j];
      const left = table[i][j - 1];
      if (diag <= up && diag <= left) {
        i--;
        j--;
      } else if (up <= left) i--;
      else j--;
    }
    path.push([i, j]);
  }
  return path.reverse();
}

/** The DP table as a trace table (rounded), with optional marks. */
export function tableStep(title, table, marks = {}) {
  return {
    title,
    rows: table.map((_, i) => `A${i}`),
    cols: (table[0] ?? []).map((_, j) => `B${j}`),
    cells: table.map((r) => r.map((v) => (v === undefined || v === null ? '' : Number.isFinite(v) ? Math.round(v) : v))),
    marks,
  };
}

/** Curves A and B drawn under every step, with A0.., B0.. labels. */
export function curveDecor(points) {
  const { A, B, ia, ib } = splitCurves(points);
  const shapes = [];
  if (A.length > 1) shapes.push({ type: 'polyline', pts: A, cls: 'accent' });
  if (B.length > 1) shapes.push({ type: 'polyline', pts: B, cls: 'good' });
  const pointLabel = {};
  const pointClass = {};
  const small = points.length > 60;
  ia.forEach((g, k) => {
    if (!small) pointLabel[g] = `A${k}`;
    pointClass[g] = 'accent';
  });
  ib.forEach((g, k) => {
    if (!small) pointLabel[g] = `B${k}`;
    pointClass[g] = 'good';
  });
  return { shapes, pointLabel, pointClass };
}

/** Points view that always shows which points form curve A and curve B. */
export function view(args) {
  const inner = createPointsView(args);
  return {
    el: inner.el,
    render(points, step = {}, { inputOnly = false } = {}) {
      const d = curveDecor(points);
      const st = inputOnly ? {} : step;
      inner.render(
        points,
        {
          ...st,
          shapes: [...d.shapes, ...(st.shapes ?? [])],
          pointLabel: { ...d.pointLabel, ...(st.pointLabel ?? {}) },
          pointClass: { ...d.pointClass, ...(st.pointClass ?? {}) },
        },
        {},
      );
    },
  };
}
