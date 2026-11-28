// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the bin packing algorithms: input checks, the lower
// bound, and trace snapshots that the records view draws as stacked bins.

export const EPS = 1e-9;

/** Returns an error message, or null if every size is a positive number no larger than the capacity. */
export function inputError({ rows = [], capacity }) {
  if (!(capacity > 0)) return 'The bin capacity must be a positive number.';
  const bad = rows.findIndex((r) => !(r.size > 0));
  if (bad !== -1) return `Item ${bad + 1} must have a positive size.`;
  const big = rows.findIndex((r) => r.size > capacity + EPS);
  if (big !== -1) return `Item ${big + 1} (size ${rows[big].size}) is larger than a bin, so no packing exists.`;
  return null;
}

/** No packing can use fewer bins than the total size divided by the capacity, rounded up. */
export function lowerBound({ rows = [], capacity }) {
  const total = rows.reduce((t, r) => t + r.size, 0);
  return total > 0 ? Math.ceil(total / capacity - EPS) : 0;
}

const label = (rows, i) => rows[i].name || String(i + 1);

/** Snapshot of the bins for the records view. `bins` is a list of lists of row indices. */
export function drawBins(rows, capacity, bins, { current = -1, target = -1, open = null } = {}) {
  return bins.map((b, j) => ({
    label: `#${j + 1}${open !== null && !open.includes(j) ? ' (closed)' : ''}`,
    capacity,
    items: b.map((i) => ({ label: label(rows, i), size: rows[i].size, cls: i === current ? 'hot' : j === target ? 'good' : open !== null && !open.includes(j) ? 'muted' : 'accent' })),
  }));
}

export const loadOf = (rows, bin) => bin.reduce((t, i) => t + rows[i].size, 0);

/** Common result shape for every algorithm. */
export function result(input, bins, trace, line, extra = {}, note) {
  const lb = lowerBound(input);
  const total = input.rows.reduce((t, r) => t + r.size, 0);
  const fill = bins.length ? (100 * total) / (bins.length * input.capacity) : 100;
  return {
    bins,
    count: bins.length,
    summary: { Bins: bins.length, 'Lower bound': lb, 'Average fill %': Math.round(fill * 10) / 10, ...extra },
    trace: trace.finish({
      line,
      bins: drawBins(input.rows, input.capacity, bins),
      vars: { bins: bins.length, 'lower bound': lb },
      note: note ?? `Done: ${bins.length} bins. No packing can use fewer than ${lb}.`,
    }),
  };
}

export const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
