// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The partitions problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as reverseLex from './reverse-lex.js';
import * as ascending from './ascending.js';
import * as countDp from './count-dp.js';
import * as pentagonal from './pentagonal.js';
import { MAX_LIST, MAX_COUNT, partitionCount } from './common.js';

export { partitionCount };

export const algorithms = [reverseLex, ascending, countDp, pentagonal];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['reverse-lex', 'ascending'];
export const options = {
  params: [{ key: 'n', label: 'n', type: 'number', min: 0, max: MAX_COUNT, step: 1, width: '5em' }],
  validate: (input) => (Number.isInteger(input.n) ? null : 'n must be a whole number.'),
  hint: `The first two algorithms list every way to write n as a sum of positive whole numbers (up to n = ${MAX_LIST}); the last two only count them (up to n = ${MAX_COUNT}). Highlighted parts were just written.`,
};

export const edgeCases = () => [
  { name: 'n = 0', input: { n: 0 } },
  { name: 'n = 1', input: { n: 1 } },
  { name: 'n = 2', input: { n: 2 } },
  { name: 'n too large to list', input: { n: 31 } },
  { name: 'n too large to count', input: { n: 201 } },
];

/** Valid answer: the right count, and (for the generators) p(n) different partitions of n. */
export function validate(input, res) {
  const { n } = input;
  const want = partitionCount(n);
  if (res.count !== want) return `counted ${res.count}, but p(${n}) = ${want}`;
  if (!res.partitions) return null;
  if (res.partitions.length !== want) return `listed ${res.partitions.length} partitions, but p(${n}) = ${want}`;
  const seen = new Set();
  for (const parts of res.partitions) {
    if (parts.some((v) => !Number.isInteger(v) || v < 1) || parts.reduce((s, v) => s + v, 0) !== n) return `${parts.join(' + ')} is not a partition of ${n}`;
    const key = [...parts].sort((x, y) => y - x).join('+');
    if (seen.has(key)) return `${parts.join(' + ')} appears twice`;
    seen.add(key);
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: res.partitions ? 'All listed, no repeats' : 'Correct count' };
}

export function resultsNote(input) {
  const { n } = input;
  return Number.isInteger(n) && n >= 0 && n <= MAX_COUNT ? `p(${n}) = ${partitionCount(n).toLocaleString('en-US')}. Reads and writes count accesses to the array of parts, as in Kelleher and O'Sullivan's comparison.` : null;
}
