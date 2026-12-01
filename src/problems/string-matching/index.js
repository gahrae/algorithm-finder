// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The string matching problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as naive from './naive.js';
import * as kmp from './kmp.js';
import * as horspool from './horspool.js';
import * as rabinKarp from './rabin-karp.js';
import * as builtinIndexof from './builtin-indexof.js';

export const algorithms = [naive, kmp, horspool, rabinKarp, builtinIndexof];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['naive', 'kmp'];
export const options = {
  fields: [
    { key: 'text', label: 'Text', type: 'text', max: 200 },
    { key: 'pattern', label: 'Pattern', type: 'text', max: 40, width: '14em' },
  ],
  hint: 'Type a text and a pattern; every algorithm reports where the pattern occurs. Green cells matched, red ones did not, grey ones are matches already found.',
};

export const edgeCases = () => [
  { name: 'empty text', input: { text: '', pattern: 'a' } },
  { name: 'empty pattern', input: { text: 'abc', pattern: '' } },
  { name: 'pattern longer than text', input: { text: 'ab', pattern: 'abc' } },
  { name: 'pattern equals text', input: { text: 'abc', pattern: 'abc' } },
];

/** Every position where the pattern occurs, by the obvious method. */
export function occurrences(text, pattern) {
  const out = [];
  if (!pattern) return out;
  for (let s = 0; s + pattern.length <= text.length; s++) if (text.startsWith(pattern, s)) out.push(s);
  return out;
}

export function validate(input, res) {
  const want = occurrences(input.text, input.pattern);
  const got = res.found ?? [];
  if (got.length !== want.length || got.some((v, i) => v !== want[i])) return `found [${got}] but the pattern occurs at [${want}]`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong matches' } : { ok: true, text: 'All matches found' };
}

export function resultsNote(input) {
  return `Text length n = ${input.text.length}, pattern length m = ${input.pattern.length}.`;
}
