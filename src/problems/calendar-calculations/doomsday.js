// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readDate, dateProblem, isLeap, mod, div, makeRun, result, dateText, WEEKDAYS, MONTHS } from './dates.js';

export const meta = { id: 'doomsday', name: "Conway's Doomsday rule" };

export const pseudocode = [
  'anchor ← Tuesday + 5 × (century mod 4)   (the doomsday of the century)',
  'y ← last two digits of the year',
  'doomsday ← anchor + ⌊y/12⌋ + (y mod 12) + ⌊(y mod 12)/4⌋   (all mod 7)',
  'pick the doomsday date of this month (4/4, 6/6, 8/8, 10/10, 12/12, 9/5, 5/9, 7/11, 11/7, 14 March, …)',
  'weekday ← doomsday + (day − that date)   (mod 7)',
];

/** Dates that fall on the year's doomsday, one per month (January and February depend on leap years). */
export const doomsdayDate = (year, month) => [isLeap(year) ? 4 : 3, isLeap(year) ? 29 : 28, 14, 4, 9, 6, 11, 8, 5, 10, 7, 12][month - 1];

/** Mental-arithmetic method: find the year's doomsday, then count from the nearest doomsday date. */
export function solve(input) {
  const date = readDate(input);
  const bad = dateProblem(date);
  if (bad) return { error: bad };
  const trace = makeRun();
  const c = div(date.year, 100);
  const anchor = mod(2 + 5 * (c % 4), 7);
  trace.push({ line: 1, value: `Century anchor: ${WEEKDAYS[anchor]}`, caption: `Century ${c}00–${c}99; ${c} mod 4 = ${c % 4}.`, vars: { anchor } });
  const y = date.year % 100;
  trace.push({ line: 2, value: `y = ${y}`, vars: { y } });
  const a = div(y, 12);
  const b = y % 12;
  const d4 = div(b, 4);
  const doomsday = mod(anchor + a + b + d4, 7);
  trace.push({
    line: 3,
    value: `Doomsday ${date.year}: ${WEEKDAYS[doomsday]}`,
    items: [{ text: `⌊y/12⌋ = ${a}` }, { text: `y mod 12 = ${b}` }, { text: `⌊${b}/4⌋ = ${d4}` }],
    caption: `${WEEKDAYS[anchor]} + ${a + b + d4} days.`,
    vars: { doomsday },
  });
  const ref = doomsdayDate(date.year, date.month);
  trace.push({ line: 4, value: `${ref} ${MONTHS[date.month - 1]} is a ${WEEKDAYS[doomsday]}`, caption: date.month <= 2 ? (isLeap(date.year) ? 'A leap year, so the January and February dates move one day later.' : 'Not a leap year.') : '', vars: { 'doomsday date': ref } });
  const weekday = mod(doomsday + date.day - ref, 7);
  return result(trace, weekday, 5, { 'Loop steps': 0 }, `${dateText(date)} is ${date.day - ref} days from ${ref} ${MONTHS[date.month - 1]}.`, { caption: dateText(date) });
}
