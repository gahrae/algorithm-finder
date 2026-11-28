// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The approximate string matching problem's code: algorithms (display order),
// input kind, example inputs and checks.
import * as bruteForce from './brute-force.js';
import * as sellers from './sellers.js';
import * as ukkonen from './ukkonen.js';
import { reference, showBest } from './common.js';

export const algorithms = [bruteForce, sellers, ukkonen];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['sellers', 'ukkonen'];
export const options = {
  fields: [
    { key: 'text', label: 'Text', type: 'text', max: 120 },
    { key: 'pattern', label: 'Pattern', type: 'text', max: 30, width: '14em' },
    { key: 'k', label: 'Edits allowed (k)', type: 'number', min: 0, max: 10, width: '5em' },
  ],
  validate: (input) => (Number.isInteger(input.k) ? null : 'k must be a whole number.'),
  hint: 'Type a text, a pattern and how many edits (insertions, deletions, substitutions) a match may need. Green text cells are where a match ends. In the table, green cells in the last row are within k edits.',
};

export const edgeCases = () => [
  { name: 'empty text', input: { text: '', pattern: 'abc', k: 1 } },
  { name: 'empty pattern', input: { text: 'abc', pattern: '', k: 0 } },
  { name: 'k at least the pattern length', input: { text: 'xyz', pattern: 'ab', k: 2 } },
  { name: 'one character each', input: { text: 'a', pattern: 'b', k: 0 } },
];

export function validate(input, res) {
  const want = reference(input.text, input.pattern, input.k);
  const got = res.ends ?? [];
  if (got.length !== want.ends.length || got.some((v, i) => v !== want.ends[i])) return `reported matches ending at [${got}] but they end at [${want.ends}]`;
  if (showBest(res.best, input.k) !== showBest(want.best, input.k)) return `best distance ${showBest(res.best, input.k)} but it is ${showBest(want.best, input.k)}`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong matches' } : { ok: true, text: 'All matches found' };
}

export function resultsNote(input) {
  return `Text length n = ${input.text.length}, pattern length m = ${input.pattern.length}, k = ${input.k}. The full table has m × n = ${input.text.length * input.pattern.length} cells. Positions are where a match ends.`;
}
