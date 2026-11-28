// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the knapsack algorithms: totals of a chosen set and the
// answer object every algorithm returns.

export const label = (rows, i) => rows[i].name || `#${i + 1}`;

export function totals(rows, chosen) {
  let weight = 0;
  let value = 0;
  for (const i of chosen) {
    weight += rows[i].weight;
    value += rows[i].value;
  }
  return { weight, value };
}

/** Row colours for the items table: chosen items green, the rest muted. */
export function chosenClasses(rows, chosen, extra = {}) {
  const set = new Set(chosen);
  const out = {};
  rows.forEach((_, i) => (out[i] = set.has(i) ? 'good' : 'muted'));
  return { ...out, ...extra };
}

export function answer(rows, chosen, work, trace) {
  const sorted = [...chosen].sort((a, b) => a - b);
  const t = totals(rows, sorted);
  return {
    chosen: sorted,
    value: t.value,
    weight: t.weight,
    summary: { Value: t.value, Weight: t.weight, Items: sorted.map((i) => label(rows, i)).join(' ') || 'none', ...work },
    trace,
  };
}
