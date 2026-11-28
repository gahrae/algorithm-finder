// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The shortest common superstring problem's code: algorithms (display
// order), input kind, example inputs and checks.
import * as greedyMerge from './greedy-merge.js';
import * as permutations from './permutations.js';
import * as subsetDp from './subset-dp.js';
import { stringsOf, reduce } from './strings.js';

export const algorithms = [greedyMerge, permutations, subsetDp];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['greedy-merge', 'subset-dp'];
export const options = {
  fields: [{ key: 'strings', label: 'Strings (one per line)', type: 'textarea', max: 300 }],
  validate(input) {
    if (stringsOf(input).length > 20) return 'At most 20 strings.';
    return null;
  },
  hint: 'Type one string per line. Each algorithm builds a string that contains all of them; the drawing shows where each one sits. Highlighted cells are the overlap being used.',
};

export const edgeCases = () => [
  { name: 'no strings', input: { strings: '' } },
  { name: 'one string', input: { strings: 'abc' } },
  { name: 'repeated string', input: { strings: 'ab\nab' } },
  { name: 'one inside another', input: { strings: 'abcd\nbc' } },
  { name: 'no overlaps', input: { strings: 'ab\ncd\nef' } },
];

/** null if res.superstring contains every input string and its length is reported correctly. */
export function validate(input, res) {
  const s = res.superstring;
  if (typeof s !== 'string') return 'no superstring returned';
  const missing = stringsOf(input).filter((t) => !s.includes(t));
  if (missing.length) return `does not contain ${missing.join(', ')}`;
  if (res.summary?.Length !== s.length) return 'reported length differs from the superstring';
  return null;
}

/** Length of a shortest superstring, when the exact method can run. */
function optimum(input) {
  const r = subsetDp.solve(input);
  return r.error ? null : r.superstring.length;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Missing a string' };
  const opt = optimum(input);
  if (opt === null) return { ok: true, text: 'Contains all' };
  const extra = res.superstring.length - opt;
  return extra ? { ok: true, text: `${extra} longer than shortest (${opt})` } : { ok: true, text: 'Shortest' };
}

export function compare(input, res, mod) {
  const opt = optimum(input);
  if (opt === null) return null;
  const extra = res.superstring.length - opt;
  if (mod?.meta?.exact && extra > 0) return { status: 'fail', detail: `${extra} longer than the shortest, but meta.exact is true` };
  return { status: 'pass', detail: extra ? `${extra} longer than the shortest (${opt})` : `shortest (${opt})` };
}

export function resultsNote(input) {
  const all = stringsOf(input);
  const kept = reduce(all);
  const total = all.reduce((t, s) => t + s.length, 0);
  return `${all.length} strings, ${total} characters in all${kept.length < all.length ? `; ${all.length - kept.length} are inside another string and can be ignored` : ''}.`;
}
