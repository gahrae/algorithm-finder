// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The subsets problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as binaryCounting from './binary-counting.js';
import * as grayCode from './gray-code.js';
import * as backtracking from './backtracking.js';
import { MAX_N, sup } from './common.js';

export const algorithms = [binaryCounting, grayCode, backtracking];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['binary-counting', 'gray-code'];
export const options = {
  params: [{ key: 'n', label: 'n (items)', type: 'number', min: 0, max: 30, step: 1, width: '5em' }],
  validate: (input) => (Number.isInteger(input.n) ? null : 'n must be a whole number.'),
  hint: `Each algorithm lists every subset of the items 1 … n. Green items are in the current subset; highlighted ones just changed. Up to n = ${MAX_N}.`,
};

export const edgeCases = () => [
  { name: 'n = 0', input: { n: 0 } },
  { name: 'n = 1', input: { n: 1 } },
  { name: 'n = 2', input: { n: 2 } },
  { name: 'n too large', input: { n: 13 } },
];

/** Valid answer: 2ⁿ subsets of 1..n, all different. */
export function validate(input, res) {
  const { n } = input;
  const subsets = res.subsets;
  if (!Array.isArray(subsets)) return 'no list of subsets';
  if (subsets.length !== 2 ** n) return `${subsets.length} subsets, but 2ⁿ = ${2 ** n}`;
  const seen = new Set();
  for (const s of subsets) {
    if (s.some((v, i) => !Number.isInteger(v) || v < 1 || v > n || (i > 0 && v <= s[i - 1]))) return `{${s}} is not a subset of 1 to ${n} in increasing order`;
    const key = s.join(',');
    if (seen.has(key)) return `{${s}} appears twice`;
    seen.add(key);
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'All different, none missing' };
}

export function resultsNote(input) {
  return Number.isInteger(input.n) && input.n >= 0 && input.n <= 40 ? `2${sup(input.n)} = ${(2 ** input.n).toLocaleString('en-US')} subsets of ${input.n} items.` : null;
}
