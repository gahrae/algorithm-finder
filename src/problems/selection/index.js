// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The selection problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as sortThenPick from './sort-then-pick.js';
import * as quickselect from './quickselect.js';
import * as quickselectLast from './quickselect-last.js';
import * as medianOfMedians from './median-of-medians.js';
import { random } from './presets.js';
import * as builtinSort from './builtin-sort.js';

export const algorithms = [sortThenPick, quickselect, quickselectLast, medianOfMedians, builtinSort];

export { presets } from './presets.js';

export const kind = 'array';
export const defaults = ['sort-then-pick', 'quickselect'];

let seed = 1;
export const options = {
  maxLength: 64,
  params: [{ key: 'k', label: 'k (1 = smallest)', type: 'number', min: 1, width: '5em' }],
  validate: (input) => (input.values.length && (input.k > input.values.length || !Number.isInteger(input.k)) ? `k must be a whole number from 1 to ${input.values.length}.` : null),
  generators: [
    ['Random, median', () => ({ values: random(21, seed++ * 7), k: 11 })],
    ['Many, median', () => ({ values: random(63, seed++ * 7), k: 32 })],
    ['Sorted, smallest', () => ({ values: random(32, seed++ * 7).sort((a, b) => a - b), k: 1 })],
  ],
  hint: 'Type numbers and k; each algorithm finds the k-th smallest (k = 1 is the minimum, k = (n + 1) / 2 the median of an odd-length list). Green marks positions that are final.',
};

export const edgeCases = () => [
  { name: 'empty', input: { values: [], k: 1 } },
  { name: 'one item', input: { values: [5], k: 1 } },
  { name: 'two items, larger', input: { values: [9, 2], k: 2 } },
  { name: 'all equal', input: { values: [7, 7, 7, 7, 7, 7, 7], k: 4 } },
  { name: 'negative numbers', input: { values: [3, -1, 0, -7, 2, 8, -3], k: 3 } },
  { name: 'k too large', input: { values: [1, 2, 3], k: 4 } },
  { name: 'exactly five', input: { values: [5, 1, 4, 2, 3], k: 5 } },
  { name: 'eleven with duplicates', input: { values: [4, 4, 1, 9, 4, 2, 2, 8, 4, 1, 6], k: 6 } },
];

/** Valid answer: the value that sits at position k − 1 once the list is sorted. */
export function validate(input, res) {
  const want = [...input.values].sort((a, b) => a - b)[input.k - 1];
  if (res.value !== want) return `answered ${res.value}, but the k-th smallest is ${want}`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'Correct' };
}

export function resultsNote(input) {
  const n = input.values.length;
  return n > 1 ? `${n} values, k = ${input.k}. For reference, n·log₂ n ≈ ${Math.round(n * Math.log2(n))} and n(n − 1)/2 = ${(n * (n - 1)) / 2}.` : null;
}
