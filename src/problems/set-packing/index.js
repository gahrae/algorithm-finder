// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The set packing problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as smallestFirst from './smallest-first.js';
import * as fewestConflicts from './fewest-conflicts.js';
import * as exact from './exact.js';
import { setsOf, universeOf } from '../set-cover/sets.js';

export const algorithms = [smallestFirst, fewestConflicts, exact];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['smallest-first', 'exact'];
export const options = {
  columns: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'elements', label: 'Elements', type: 'list' },
  ],
  maxRows: 40,
  hint: 'One set per line: a name, a comma, then its elements as numbers separated by spaces. The chosen sets must not share any element. Chosen sets are highlighted; greyed sets were ruled out.',
};

export const edgeCases = () => [
  { name: 'no sets', input: { rows: [] } },
  { name: 'one empty set', input: { rows: [{ name: 'A', elements: [] }] } },
  { name: 'one set', input: { rows: [{ name: 'A', elements: [1, 2] }] } },
  { name: 'identical sets', input: { rows: [{ name: 'A', elements: [1, 2] }, { name: 'B', elements: [2, 1, 1] }] } },
];

/** null if res.chosen lists distinct rows that are pairwise disjoint. */
export function validate(input, res) {
  const sets = setsOf(input);
  const chosen = res.chosen ?? [];
  if (new Set(chosen).size !== chosen.length) return 'a set is chosen twice';
  if (chosen.some((i) => !Number.isInteger(i) || i < 0 || i >= sets.length)) return 'chosen sets must be row numbers';
  const seen = new Set();
  for (const i of chosen)
    for (const x of sets[i]) {
      if (seen.has(x)) return `element ${x} is in two chosen sets`;
      seen.add(x);
    }
  if (res.summary?.['Sets packed'] !== chosen.length) return 'reported count differs from the chosen sets';
  return null;
}

function optimum(input) {
  const r = exact.solve(input);
  return r.error ? null : r.chosen.length;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Sets overlap' };
  const opt = optimum(input);
  if (opt === null) return { ok: true, text: 'Disjoint' };
  const k = res.chosen.length;
  return k === opt ? { ok: true, text: 'Largest' } : { ok: true, text: `${opt - k} fewer than largest (${opt})` };
}

export function compare(input, res, mod) {
  const opt = optimum(input);
  if (opt === null) return null;
  const short = opt - res.chosen.length;
  if (mod?.meta?.exact && short > 0) return { status: 'fail', detail: `${short} fewer than the largest packing, but meta.exact is true` };
  return { status: 'pass', detail: short ? `${short} fewer than the largest packing (${opt})` : `largest packing (${opt})` };
}

export function resultsNote(input) {
  const sets = setsOf(input);
  const k = Math.max(0, ...sets.map((s) => s.length));
  return `${sets.length} sets over ${universeOf(sets).length} elements; the largest set has ${k} element${k === 1 ? '' : 's'}.`;
}
