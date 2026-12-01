// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readDate, dateProblem, makeRun, result, dateText, WEEKDAYS } from './dates.js';

export const meta = { id: 'builtin-date', name: 'Built-in Date', everyday: true };

export const pseudocode = [
  'const d = new Date(2000, 0, 1, 12)   (any date; noon keeps clear of midnight clock changes)',
  'd.setFullYear(year, month − 1, day)   (months count from 0; this also handles years below 100)',
  'return d.getDay()   (0 = Sunday … 6 = Saturday)',
];

/** JavaScript's own dates. Not an algorithm: the engine works out the weekday. */
export function solve(input) {
  const date = readDate(input);
  const bad = dateProblem(date);
  if (bad) return { error: bad };
  const trace = makeRun();
  const d = new Date(2000, 0, 1, 12);
  trace.push({ line: 1, value: 'new Date(2000, 0, 1, 12)', note: 'Start from any date. new Date(year, …) would read a two-digit year as 19xx, so the year is set separately.' });
  d.setFullYear(date.year, date.month - 1, date.day);
  trace.push({ line: 2, value: `setFullYear(${date.year}, ${date.month - 1}, ${date.day})`, caption: dateText(date), note: `Month ${date.month} is passed as ${date.month - 1}, because January is 0.` });
  const weekday = d.getDay();
  return result(trace, weekday, 3, {}, `getDay() returns ${weekday}: ${WEEKDAYS[weekday]}.`, { caption: dateText(date) });
}
