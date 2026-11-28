// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The bin packing problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as nextFit from './next-fit.js';
import * as firstFit from './first-fit.js';
import * as bestFit from './best-fit.js';
import * as firstFitDecreasing from './first-fit-decreasing.js';
import * as exact from './exact.js';
import { EPS, lowerBound, inputError } from './pack.js';
import { mulberry32 } from '../../lib/rng.js';

export const algorithms = [nextFit, firstFit, bestFit, firstFitDecreasing, exact];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['first-fit', 'first-fit-decreasing'];

let seed = 1;
const randomItems = (n, lo, hi) => {
  const r = mulberry32(seed++ * 11);
  return Array.from({ length: n }, (_, i) => ({ name: String.fromCharCode(97 + (i % 26)) + (i >= 26 ? '2' : ''), size: lo + Math.floor(r() * (hi - lo + 1)) }));
};

export const options = {
  columns: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'size', label: 'Size', type: 'number' },
  ],
  params: [{ key: 'capacity', label: 'Bin capacity', type: 'number', min: 1 }],
  maxRows: 40,
  generators: [
    ['Random 12', () => ({ rows: randomItems(12, 10, 70), capacity: 100 })],
    ['Random 30', () => ({ rows: randomItems(30, 5, 60), capacity: 100 })],
    ['Big items', () => ({ rows: randomItems(16, 30, 70), capacity: 100 })],
  ],
  validate: (input) => inputError(input),
  hint: 'One item per line as "name, size". Every item must fit in one bin. Each bar is a bin; the outline is its capacity. Items are placed in the order listed, except by first fit decreasing and the exact search, which sort them first.',
};

export const edgeCases = () => [
  { name: 'no items', input: { rows: [], capacity: 10 } },
  { name: 'one item', input: { rows: [{ name: 'a', size: 4 }], capacity: 10 } },
  { name: 'item fills a bin exactly', input: { rows: [{ name: 'a', size: 10 }, { name: 'b', size: 10 }], capacity: 10 } },
  { name: 'fractional sizes', input: { rows: [{ name: 'a', size: 0.5 }, { name: 'b', size: 0.3 }, { name: 'c', size: 0.2 }, { name: 'd', size: 0.7 }], capacity: 1 } },
  { name: 'item too big (refused)', input: { rows: [{ name: 'a', size: 12 }], capacity: 10 } },
  { name: 'zero size (refused)', input: { rows: [{ name: 'a', size: 0 }], capacity: 10 } },
];

/** A valid packing puts every item in exactly one bin and overfills none. */
export function validate(input, res) {
  if (inputError(input)) return null;
  const n = input.rows.length;
  if (!Array.isArray(res.bins)) return 'no bins returned';
  if (res.count !== res.bins.length) return `reported ${res.count} bins but returned ${res.bins.length}`;
  const seen = new Uint8Array(n);
  for (const [j, b] of res.bins.entries()) {
    if (!b.length) return `bin ${j + 1} is empty`;
    let load = 0;
    for (const i of b) {
      if (!(i >= 0 && i < n) || seen[i]) return `item index ${i} is missing or packed twice`;
      seen[i] = 1;
      load += input.rows[i].size;
    }
    if (load > input.capacity + EPS) return `bin ${j + 1} holds ${load}, more than the capacity ${input.capacity}`;
  }
  if (seen.some((v) => !v)) return 'some item was not packed';
  return null;
}

export function check(input, res, all) {
  if (validate(input, res)) return { ok: false, text: 'Invalid packing' };
  const lb = lowerBound(input);
  if (res.count === lb) return { ok: true, text: 'Optimal (meets the lower bound)' };
  const opt = all?.find((r) => r && !r.error && r.summary?.['Search nodes'] !== undefined)?.count;
  if (opt !== undefined) return res.count === opt ? { ok: true, text: 'Optimal (matches exact search)' } : { ok: true, text: `${res.count - opt} more than optimal` };
  return { ok: true, text: `Valid, ${res.count - lb} above the lower bound` };
}

export function resultsNote(input) {
  if (inputError(input)) return null;
  const total = input.rows.reduce((t, r) => t + r.size, 0);
  return `${input.rows.length} items, total size ${Math.round(total * 100) / 100}, capacity ${input.capacity}. Lower bound: ceil(${Math.round(total * 100) / 100} / ${input.capacity}) = ${lowerBound(input)} bins.`;
}
