// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The permutations problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as lexicographic from './lexicographic.js';
import * as heap from './heap.js';
import * as sjt from './sjt.js';
import { factorial, MAX_N } from './common.js';

export const algorithms = [lexicographic, heap, sjt];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['lexicographic', 'heap'];
export const options = {
  params: [{ key: 'n', label: 'n (items to arrange)', type: 'number', min: 0, max: 12, step: 1, width: '5em' }],
  validate: (input) => (Number.isInteger(input.n) ? null : 'n must be a whole number.'),
  hint: `Each algorithm lists every arrangement of 1 … n. Highlighted boxes just moved. Up to n = ${MAX_N}; larger n is refused because n! grows so fast.`,
};

export const edgeCases = () => [
  { name: 'n = 0', input: { n: 0 } },
  { name: 'n = 1', input: { n: 1 } },
  { name: 'n = 2', input: { n: 2 } },
  { name: 'n too large', input: { n: 9 } },
];

/** Valid answer: n! arrangements of 1..n, all different. */
export function validate(input, res) {
  const { n } = input;
  const perms = res.perms;
  if (!Array.isArray(perms)) return 'no list of permutations';
  if (perms.length !== factorial(n)) return `${perms.length} permutations, but n! = ${factorial(n)}`;
  const seen = new Set();
  for (const p of perms) {
    if (p.length !== n || [...p].sort((x, y) => x - y).some((v, i) => v !== i + 1)) return `[${p}] is not an arrangement of 1 to ${n}`;
    const key = p.join(',');
    if (seen.has(key)) return `[${p}] appears twice`;
    seen.add(key);
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'All different, none missing' };
}

export function resultsNote(input) {
  return Number.isInteger(input.n) && input.n >= 0 && input.n <= 20 ? `n! = ${factorial(input.n).toLocaleString('en-US')} permutations of ${input.n} items.` : null;
}
