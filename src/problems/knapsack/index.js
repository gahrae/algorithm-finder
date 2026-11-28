// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The knapsack problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as greedyRatio from './greedy-ratio.js';
import * as dynamicProgramming from './dynamic-programming.js';
import * as bruteForce from './brute-force.js';
import { totals } from './common.js';
import { mulberry32 } from '../../lib/rng.js';

export const algorithms = [greedyRatio, dynamicProgramming, bruteForce];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['greedy-ratio', 'dynamic-programming'];

let seed = 1;
const randomItems = (n) => {
  const r = mulberry32(seed++ * 13);
  return Array.from({ length: n }, (_, i) => ({ name: String.fromCharCode(65 + i), weight: 1 + Math.floor(r() * 12), value: 1 + Math.floor(r() * 30) }));
};

export const options = {
  columns: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'weight', label: 'Weight', type: 'number' },
    { key: 'value', label: 'Value', type: 'number' },
  ],
  params: [{ key: 'capacity', label: 'Capacity', type: 'number', min: 0, max: 100000 }],
  maxRows: 30,
  generators: [
    ['8 random items', () => ({ rows: randomItems(8), capacity: 25 })],
    ['14 random items', () => ({ rows: randomItems(14), capacity: 40 })],
  ],
  validate: (input) => (input.rows.some((r) => r.weight < 0 || r.value < 0) ? 'Weights and values must not be negative.' : null),
  hint: 'Edit the items (name, weight, value), one per line, and the capacity. Green rows are in the knapsack.',
};

export const edgeCases = () => [
  { name: 'no items', input: { rows: [], capacity: 10 } },
  { name: 'zero capacity', input: { rows: [{ name: 'a', weight: 2, value: 3 }], capacity: 0 } },
  { name: 'nothing fits', input: { rows: [{ name: 'a', weight: 5, value: 3 }, { name: 'b', weight: 7, value: 4 }], capacity: 4 } },
  { name: 'everything fits', input: { rows: [{ name: 'a', weight: 1, value: 1 }, { name: 'b', weight: 2, value: 2 }], capacity: 10 } },
  { name: 'zero weight item', input: { rows: [{ name: 'a', weight: 0, value: 5 }, { name: 'b', weight: 3, value: 4 }], capacity: 2 } },
];

/** Valid answer: distinct real items, within capacity, with the reported totals. */
export function validate(input, res) {
  const rows = input.rows ?? [];
  const chosen = res.chosen;
  if (!Array.isArray(chosen)) return 'no chosen items';
  if (new Set(chosen).size !== chosen.length || chosen.some((i) => !Number.isInteger(i) || i < 0 || i >= rows.length)) return 'chosen items must be distinct item numbers';
  const t = totals(rows, chosen);
  if (t.weight > input.capacity) return `weight ${t.weight} is over the capacity ${input.capacity}`;
  if (t.value !== res.value || t.weight !== res.weight) return `reported value ${res.value} and weight ${res.weight}, but the items add up to ${t.value} and ${t.weight}`;
  return null;
}

/** Best possible value, by a plain one-row table (null if weights are not whole numbers or the table is too big). */
export function optimum({ rows = [], capacity = 0 }) {
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > 200000 || rows.some((r) => !Number.isInteger(r.weight) || r.weight < 0)) return null;
  const f = new Array(capacity + 1).fill(0);
  for (const { weight, value } of rows) for (let c = capacity; c >= weight; c--) f[c] = Math.max(f[c], f[c - weight] + value);
  return f[capacity];
}

/** Results table: each value against the optimum. */
export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Invalid' };
  const best = optimum(input);
  if (best === null) return { ok: true, text: 'Fits' };
  if (res.value >= best) return { ok: true, text: 'Optimal' };
  return { ok: false, text: `${Math.round((100 * (best - res.value)) / best)}% below optimum (${best})` };
}

export function resultsNote(input) {
  const n = input.rows?.length ?? 0;
  return `${n} items, capacity ${input.capacity}. Brute force tries 2ⁿ = ${(2 ** n).toLocaleString()} subsets; the table has (n + 1)(C + 1) = ${((n + 1) * (input.capacity + 1)).toLocaleString()} cells.`;
}
