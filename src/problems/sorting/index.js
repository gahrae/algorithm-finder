// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The sorting problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as insertionSort from './insertion-sort.js';
import * as mergeSort from './merge-sort.js';
import * as quicksort from './quicksort.js';
import * as randomizedQuicksort from './randomized-quicksort.js';
import * as heapsort from './heapsort.js';
import { mulberry32 } from '../../lib/rng.js';
import * as builtinSort from './builtin-sort.js';

export const algorithms = [insertionSort, mergeSort, quicksort, randomizedQuicksort, heapsort, builtinSort];

export { presets } from './presets.js';

export const kind = 'array';
export const defaults = ['insertion-sort', 'merge-sort'];

let seed = 1;
const randomValues = (n, max = 99) => {
  const r = mulberry32(seed++ * 7);
  return Array.from({ length: n }, () => 1 + Math.floor(r() * max));
};

export const options = {
  maxLength: 64,
  generators: [
    ['Random', () => ({ values: randomValues(16) })],
    ['Sorted', () => ({ values: randomValues(16).sort((a, b) => a - b) })],
    ['Reversed', () => ({ values: randomValues(16).sort((a, b) => b - a) })],
    ['Many', () => ({ values: randomValues(48) })],
  ],
};

export const edgeCases = () => [
  { name: 'empty', input: { values: [] } },
  { name: 'one item', input: { values: [5] } },
  { name: 'all equal', input: { values: [7, 7, 7, 7] } },
  { name: 'negative numbers', input: { values: [3, -1, 0, -7, 2] } },
];

/** Valid answer: the input's values, in order. */
export function validate(input, res) {
  const want = [...input.values].sort((a, b) => a - b);
  if (!Array.isArray(res.sorted) || res.sorted.length !== want.length || res.sorted.some((v, i) => v !== want[i])) return 'result is not the input in sorted order';
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Not sorted' } : { ok: true, text: 'Sorted' };
}

export function resultsNote(input) {
  const n = input.values.length;
  return n > 1 ? `${n} values. For reference, n·log₂ n ≈ ${Math.round(n * Math.log2(n))} and n²/2 = ${(n * n) / 2}.` : null;
}
