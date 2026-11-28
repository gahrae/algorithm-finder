// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The longest common substring problem's code: algorithms (display order),
// input kind, example inputs and checks.
import * as bruteForce from './brute-force.js';
import * as dp from './dp.js';
import * as suffixArray from './suffix-array.js';
import { referenceLength } from './common.js';

export const algorithms = [bruteForce, dp, suffixArray];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['dp', 'suffix-array'];
export const options = {
  fields: [
    { key: 'a', label: 'String A', type: 'text', max: 80 },
    { key: 'b', label: 'String B', type: 'text', max: 80 },
  ],
  hint: 'Type two strings; every algorithm finds a longest piece of text that appears, unbroken, in both. Green marks the longest piece found so far; red marks the piece being looked at now.',
};

export const edgeCases = () => [
  { name: 'both empty', input: { a: '', b: '' } },
  { name: 'one empty', input: { a: 'abc', b: '' } },
  { name: 'nothing in common', input: { a: 'abc', b: 'xyz' } },
  { name: 'one character each, equal', input: { a: 'a', b: 'a' } },
  { name: 'identical strings', input: { a: 'banana', b: 'banana' } },
];

export function validate(input, res) {
  const want = referenceLength(input.a, input.b);
  if (res.length !== want) return `reported length ${res.length} but the longest common substring has length ${want}`;
  const sub = res.substring ?? '';
  if (sub.length !== want) return `substring "${sub}" does not have length ${want}`;
  if (want && (input.a.slice(res.posA, res.posA + want) !== sub || input.b.slice(res.posB, res.posB + want) !== sub)) return `"${sub}" is not at the reported positions in both strings`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'Longest' };
}

export function resultsNote(input) {
  return `Lengths n = ${input.a.length} and m = ${input.b.length}; the table has n × m = ${input.a.length * input.b.length} cells. Ties are broken differently, so two methods may report different substrings of the same length.`;
}
