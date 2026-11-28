// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The suffix array problem's code: algorithms (display order), input kind,
// example inputs and checks. Each method builds an index of the text once,
// then answers every query in the list.
import * as scan from './scan.js';
import * as naiveSort from './naive-sort.js';
import * as prefixDoubling from './prefix-doubling.js';
import * as suffixTrie from './suffix-trie.js';
import { patternsOf, occurrences } from './common.js';
import { createSuffixView } from './view.js';

export const algorithms = [scan, naiveSort, prefixDoubling, suffixTrie];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['scan', 'prefix-doubling'];
export const options = {
  fields: [
    { key: 'text', label: 'Text', type: 'text', max: 40 },
    { key: 'patterns', label: 'Queries (separated by spaces)', type: 'text', max: 80, width: '20em' },
  ],
  hint: 'Type a text (up to 40 characters) and some queries separated by spaces. Each method builds its index once, then answers every query. The table shows the suffixes in sorted order.',
};

export const view = createSuffixView;

export const edgeCases = () => [
  { name: 'empty text', input: { text: '', patterns: 'a' } },
  { name: 'no queries', input: { text: 'abc', patterns: '' } },
  { name: 'one character', input: { text: 'a', patterns: 'a b aa' } },
  { name: 'query longer than text', input: { text: 'ab', patterns: 'abc' } },
  { name: 'query equals text', input: { text: 'abab', patterns: 'abab ab' } },
];

/** Every query's matches must be exactly its occurrences; a returned suffix array must be sorted. */
export function validate(input, res) {
  const text = input.text ?? '';
  for (const p of patternsOf(input)) {
    const want = occurrences(text, p);
    const got = res.found?.[p] ?? [];
    if (got.length !== want.length || got.some((v, i) => v !== want[i])) return `"${p}": found [${got}] but it occurs at [${want}]`;
  }
  if (res.sa) {
    if (res.sa.length !== text.length || new Set(res.sa).size !== text.length) return 'the suffix array must list every start position once';
    for (let r = 1; r < res.sa.length; r++) if (text.slice(res.sa[r - 1]) >= text.slice(res.sa[r])) return `suffixes at ranks ${r - 1} and ${r} are out of order`;
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong matches' } : { ok: true, text: 'All matches found' };
}

export function resultsNote(input) {
  const n = (input.text ?? '').length;
  return `Text length n = ${n}, ${patternsOf(input).length} queries. Build steps are character comparisons (sorting), rank comparisons (doubling) or characters walked (trie). Index size counts array entries or trie nodes.`;
}
