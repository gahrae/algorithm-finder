// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The random number problem's code: algorithms (display order), input kind,
// example inputs and checks. The drawing (die-roll histogram and pairs of
// consecutive outputs) is in view.js.
import * as middleSquare from './middle-square.js';
import * as lcg from './lcg.js';
import * as xorshift from './xorshift.js';
import * as mulberry32 from './mulberry32.js';
import { MAX_COUNT, CHI2_5PCT } from './stats.js';

export const algorithms = [middleSquare, lcg, xorshift, mulberry32];

export { presets } from './presets.js';
export { createRandomView as view } from './view.js';

export const kind = 'number';
export const defaults = ['lcg', 'mulberry32'];

export const options = {
  params: [
    { key: 'seed', label: 'Seed', type: 'number', min: 0, max: 4294967295 },
    { key: 'count', label: 'How many numbers', type: 'number', min: 0, max: MAX_COUNT },
  ],
  validate: (input) => (Number.isInteger(input.seed) && Number.isInteger(input.count) ? null : 'Seed and count must be whole numbers.'),
  hint: `Each generator turns the seed into a stream of numbers between 0 and 1, rolled into die faces 1 to 6. Bars show how often each face came up; the dots plot each output against the next one.`,
};

export const edgeCases = () => [
  { name: 'no numbers', input: { seed: 1, count: 0 } },
  { name: 'one number', input: { seed: 1, count: 1 } },
  { name: 'seed zero', input: { seed: 0, count: 20 } },
  { name: 'largest seed', input: { seed: 4294967295, count: 20 } },
];

/** Valid answer: `count` values, each in [0, 1). */
export function validate(input, res) {
  const n = Math.max(0, Math.min(MAX_COUNT, Math.floor(input.count)));
  if (!Array.isArray(res.values) || res.values.length !== n) return `expected ${n} values`;
  if (res.values.some((u) => !(u >= 0 && u < 1))) return 'every value must be in [0, 1)';
  return null;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Invalid' };
  const n = res.values.length;
  if (n < 30) return { ok: true, text: 'Too few to judge' };
  if (res.stats.repeat) return { ok: false, text: `Cycles after ${res.stats.repeat.at}` };
  if (res.stats.chi > CHI2_5PCT) return { ok: false, text: 'Die looks unfair' };
  return { ok: true, text: 'Passes this check' };
}

export function resultsNote(input) {
  const n = Math.floor(input.count);
  return n > 0 ? `${n} outputs, so each die face should come up about ${Math.round(n / 6)} times. A fair die gives a chi-squared value above ${CHI2_5PCT} only 5% of the time. Passing this one check says little: real test suites run hundreds.` : null;
}
