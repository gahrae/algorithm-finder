// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The job scheduling page's code: choose jobs (intervals) for one machine so
// that none overlap, either as many as possible or the most total weight.
import * as earliestFinish from './earliest-finish.js';
import * as earliestStart from './earliest-start.js';
import * as shortestFirst from './shortest-first.js';
import * as weightedDp from './weighted-dp.js';
import { overlaps, weightOf } from './common.js';
import { mulberry32 } from '../../lib/rng.js';

export const algorithms = [earliestFinish, earliestStart, shortestFirst, weightedDp];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['earliest-finish', 'earliest-start'];

function randomJobs(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const start = Math.floor(r() * 20);
    const len = 1 + Math.floor(r() * 6);
    return { name: String.fromCharCode(65 + i), start, end: start + len, weight: 1 + Math.floor(r() * 9) };
  });
}
let seed = 11;

export const options = {
  columns: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'start', label: 'Start', type: 'number' },
    { key: 'end', label: 'End', type: 'number' },
    { key: 'weight', label: 'Weight', type: 'number' },
  ],
  maxRows: 20,
  generators: [
    ['Random 10', () => ({ rows: randomJobs(10, seed++) })],
    ['Random 16', () => ({ rows: randomJobs(16, seed++) })],
  ],
  validate: (input) => (input.rows.some((r) => !(r.end > r.start)) ? 'Each job must end after it starts.' : null),
  hint: 'One job per line: name, start, end, weight. A job runs from its start up to its end, so one ending at 5 and another starting at 5 do not clash. Green bars are kept, faded ones were skipped because they clash, and the red one is being considered.',
};

export const edgeCases = () => [
  { name: 'no jobs', input: { rows: [] } },
  { name: 'one job', input: { rows: [{ name: 'A', start: 0, end: 3, weight: 2 }] } },
  { name: 'identical jobs', input: { rows: [{ name: 'A', start: 1, end: 4, weight: 1 }, { name: 'B', start: 1, end: 4, weight: 1 }] } },
  { name: 'touching jobs', input: { rows: [{ name: 'A', start: 0, end: 2, weight: 1 }, { name: 'B', start: 2, end: 4, weight: 1 }] } },
];

/** Valid answer: distinct job indices, no two of which overlap. */
export function validate(input, res) {
  const rows = input.rows ?? [];
  const c = res.chosen;
  if (!Array.isArray(c)) return 'no list of chosen jobs';
  if (c.some((i) => !Number.isInteger(i) || i < 0 || i >= rows.length)) return 'a chosen job does not exist';
  if (new Set(c).size !== c.length) return 'a job is chosen twice';
  for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) if (overlaps(rows[c[a]], rows[c[b]])) return `${rows[c[a]].name} and ${rows[c[b]].name} overlap`;
  return null;
}

/** The best possible count and weight, from the two exact methods. */
export function optimum(input) {
  return { count: earliestFinish.solve(input).chosen.length, weight: weightedDp.solve(input).weight };
}

export function check(input, res) {
  const bad = validate(input, res);
  if (bad) return { ok: false, text: bad };
  const best = optimum(input);
  const count = res.chosen.length === best.count ? 'most jobs' : `${res.chosen.length} of a possible ${best.count} jobs`;
  const weight = res.weight === best.weight ? 'most weight' : `weight ${res.weight} of a possible ${best.weight}`;
  return { ok: res.chosen.length === best.count || res.weight === best.weight, text: `${count}; ${weight}` };
}

export function resultsNote(input) {
  const rows = input.rows ?? [];
  if (!rows.length) return null;
  const total = rows.reduce((t, r) => t + weightOf(r), 0);
  return `${rows.length} jobs with total weight ${total}. Earliest finish first maximises the number of jobs; the dynamic program maximises the total weight.`;
}
