// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The searching problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as linearSearch from './linear-search.js';
import * as binarySearch from './binary-search.js';
import * as interpolationSearch from './interpolation-search.js';
import * as exponentialSearch from './exponential-search.js';
import { sortedDistinct } from './presets.js';
import { mulberry32 } from '../../lib/rng.js';
import * as builtinIndexof from './builtin-indexof.js';

export const algorithms = [linearSearch, binarySearch, interpolationSearch, exponentialSearch, builtinIndexof];

export { presets } from './presets.js';

export const kind = 'array';
export const defaults = ['linear-search', 'binary-search'];

let seed = 1;
const pick = (values) => values[Math.floor(mulberry32(seed++ * 31)() * values.length)];

export const options = {
  maxLength: 64,
  params: [{ key: 'target', label: 'Find', type: 'number', width: '6em' }],
  generators: [
    ['Sorted', () => { const values = sortedDistinct(24, seed * 13); return { values, target: pick(values) }; }],
    ['Sorted, many', () => { const values = sortedDistinct(64, seed * 17, 300); return { values, target: pick(values) }; }],
  ],
  hint: 'Type numbers and a value to find. Binary, interpolation and exponential search need the numbers in increasing order. A probe is one array item read and compared with the target.',
};

export const edgeCases = () => [
  { name: 'empty', input: { values: [], target: 3 } },
  { name: 'one item, found', input: { values: [5], target: 5 } },
  { name: 'one item, missing', input: { values: [5], target: 4 } },
  { name: 'all equal', input: { values: [7, 7, 7, 7], target: 7 } },
  { name: 'all equal, missing', input: { values: [7, 7, 7, 7], target: 8 } },
  { name: 'duplicates', input: { values: [1, 2, 2, 2, 3, 9], target: 2 } },
  { name: 'negative numbers', input: { values: [-9, -4, -1, 0, 6], target: -4 } },
  { name: 'smaller than everything', input: { values: [10, 20, 30], target: 1 } },
  { name: 'larger than everything', input: { values: [10, 20, 30], target: 99 } },
];

/** Valid answer: a position holding the target, or "not found" (-1) only when it is absent. */
export function validate(input, res) {
  const { values, target } = input;
  if (!Number.isInteger(res.index)) return 'no index returned';
  if (res.index === -1) return values.includes(target) ? `said not found, but ${target} is at position ${values.indexOf(target)}` : null;
  if (res.index < 0 || res.index >= values.length || values[res.index] !== target) return `position ${res.index} does not hold ${target}`;
  return null;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Wrong' };
  return { ok: true, text: res.index === -1 ? 'Correctly absent' : 'Correct' };
}

export function resultsNote(input) {
  const n = input.values.length;
  return n > 1 ? `${n} values. For reference, ⌊log₂ n⌋ + 1 = ${Math.floor(Math.log2(n)) + 1}, the most probes binary search can need.` : null;
}
