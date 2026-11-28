// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The set cover problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as greedy from './greedy.js';
import * as primalDual from './primal-dual.js';
import * as exact from './exact.js';
import { setsOf, universeOf } from './sets.js';

export const algorithms = [greedy, primalDual, exact];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['greedy', 'exact'];
export const options = {
  columns: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'elements', label: 'Elements', type: 'list' },
  ],
  maxRows: 40,
  hint: 'One set per line: a name, a comma, then its elements as numbers separated by spaces. Every element that appears in some set must be covered. Chosen sets are highlighted.',
};

export const edgeCases = () => [
  { name: 'no sets', input: { rows: [] } },
  { name: 'one empty set', input: { rows: [{ name: 'A', elements: [] }] } },
  { name: 'one set', input: { rows: [{ name: 'A', elements: [1, 2, 3] }] } },
  { name: 'duplicate elements and identical sets', input: { rows: [{ name: 'A', elements: [1, 1, 2] }, { name: 'B', elements: [2, 1] }] } },
];

/** null if res.chosen is a set of distinct row indices whose union covers every element. */
export function validate(input, res) {
  const sets = setsOf(input);
  const chosen = res.chosen ?? [];
  if (new Set(chosen).size !== chosen.length) return 'a set is chosen twice';
  if (chosen.some((i) => !Number.isInteger(i) || i < 0 || i >= sets.length)) return 'chosen sets must be row numbers';
  const covered = new Set(chosen.flatMap((i) => sets[i]));
  const missed = universeOf(sets).filter((x) => !covered.has(x));
  if (missed.length) return `elements ${missed.join(', ')} are not covered`;
  if (res.summary?.['Sets chosen'] !== chosen.length) return 'reported count differs from the chosen sets';
  return null;
}

/** Smallest cover size, for inputs small enough for exact search. */
function optimum(input) {
  const r = exact.solve(input);
  return r.error ? null : r.chosen.length;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Not a cover' };
  const opt = optimum(input);
  if (opt === null) return { ok: true, text: 'Valid cover' };
  const k = res.chosen.length;
  return k === opt ? { ok: true, text: 'Smallest' } : { ok: true, text: `${k - opt} more than smallest (${opt})` };
}

export function compare(input, res, mod) {
  const opt = optimum(input);
  if (opt === null) return null;
  const extra = res.chosen.length - opt;
  if (mod?.meta?.exact && extra > 0) return { status: 'fail', detail: `${extra} more than the smallest cover, but meta.exact is true` };
  return { status: 'pass', detail: extra ? `${extra} more than the smallest cover (${opt})` : `smallest cover (${opt})` };
}

export function resultsNote(input) {
  const sets = setsOf(input);
  return `${sets.length} sets, ${universeOf(sets).length} elements to cover.`;
}
