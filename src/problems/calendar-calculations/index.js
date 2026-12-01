// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The calendar page's code: find the day of the week of a Gregorian date.
import * as zeller from './zeller.js';
import * as doomsday from './doomsday.js';
import * as countDays from './count-days.js';
import { readDate, dateProblem, isLeap, WEEKDAYS } from './dates.js';
import { mulberry32 } from '../../lib/rng.js';
import * as builtinDate from './builtin-date.js';

export const algorithms = [zeller, doomsday, countDays, builtinDate];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['zeller', 'count-days'];

let seed = 3;
export const options = {
  params: [
    { key: 'year', label: 'Year', type: 'number', min: 1, max: 9999 },
    { key: 'month', label: 'Month (1–12)', type: 'number', min: 1, max: 12 },
    { key: 'day', label: 'Day', type: 'number', min: 1, max: 31 },
  ],
  generators: [
    [
      'Random date',
      () => {
        const r = mulberry32(seed++);
        const year = 1600 + Math.floor(r() * 800);
        const month = 1 + Math.floor(r() * 12);
        return { year, month, day: 1 + Math.floor(r() * 28) };
      },
    ],
    [
      'Today',
      () => {
        const t = new Date();
        return { year: t.getFullYear(), month: t.getMonth() + 1, day: t.getDate() };
      },
    ],
  ],
  validate: (input) => dateProblem(readDate(input)),
  hint: 'Enter a date in the Gregorian calendar, extended back before 1582 as if it had always been in use (the proleptic Gregorian calendar).',
};

export const edgeCases = () => [
  { name: 'first day of year 1', input: { year: 1, month: 1, day: 1 } },
  { name: 'leap day 2000', input: { year: 2000, month: 2, day: 29 } },
  { name: '28 February 1900', input: { year: 1900, month: 2, day: 28 } },
  { name: 'last day of 9999', input: { year: 9999, month: 12, day: 31 } },
];

/** The weekday JavaScript's Date gives for this date (it uses the proleptic Gregorian calendar). */
export function jsWeekday({ year, month, day }) {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day); // setUTCFullYear avoids the 1900s rule for two-digit years
  return d.getUTCDay();
}

export function validate(input, res) {
  if (!Number.isInteger(res.weekday) || res.weekday < 0 || res.weekday > 6) return 'no weekday';
  const want = jsWeekday(readDate(input));
  return res.weekday === want ? null : `gave ${WEEKDAYS[res.weekday]}, but JavaScript's Date says ${WEEKDAYS[want]}`;
}

export function check(input, res) {
  const bad = validate(input, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'Matches JavaScript Date' };
}

export function resultsNote(input) {
  const d = readDate(input);
  if (dateProblem(d)) return null;
  return `${d.year} is ${isLeap(d.year) ? '' : 'not '}a leap year in the Gregorian calendar.`;
}
