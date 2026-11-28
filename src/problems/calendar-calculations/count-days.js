// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readDate, dateProblem, isLeap, monthLength, makeRun, result, dateText, MONTHS } from './dates.js';

export const meta = { id: 'count-days', name: 'Count days from a reference date' };

export const pseudocode = [
  'days ← 0   (1 January of year 1 is day 1, a Monday)',
  'for each year before this one: days ← days + 365, or 366 in a leap year',
  'for each month before this one: days ← days + its length',
  'days ← days + day of the month',
  'weekday ← days mod 7   (0 = Sunday)',
];

/** The day-number approach: turn the date into a count of days, then take it mod 7. */
export function solve(input) {
  const date = readDate(input);
  const bad = dateProblem(date);
  if (bad) return { error: bad };
  const trace = makeRun();
  let days = 0;
  let steps = 0;
  trace.push({ line: 1, value: '0 days', caption: 'Counting starts before 1 January of year 1 (proleptic Gregorian calendar).' });
  for (let y = 1; y < date.year; y++) {
    days += isLeap(y) ? 366 : 365;
    steps++;
    if (y % 100 === 0 || y === date.year - 1) trace.push({ line: 2, value: `${days.toLocaleString('en')} days`, caption: `Up to the end of ${y}.`, vars: { year: y, 'loop steps': steps } });
  }
  for (let m = 1; m < date.month; m++) {
    days += monthLength(date.year, m);
    steps++;
    trace.push({ line: 3, value: `${days.toLocaleString('en')} days`, caption: `Up to the end of ${MONTHS[m - 1]} ${date.year}.`, vars: { 'loop steps': steps } });
  }
  days += date.day;
  trace.push({ line: 4, value: `${days.toLocaleString('en')} days`, caption: `${dateText(date)} is day ${days.toLocaleString('en')}.`, vars: { days } });
  const weekday = days % 7;
  return { ...result(trace, weekday, 5, { 'Day number': days, 'Loop steps': steps }, `${days} mod 7 = ${weekday}.`, { caption: dateText(date) }), dayNumber: days };
}
