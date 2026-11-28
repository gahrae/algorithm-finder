// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared date helpers for the calendar page: Gregorian leap years, month
// lengths, weekday names and the result object. Weekdays are numbered
// 0 = Sunday … 6 = Saturday, as JavaScript's Date.getDay() does.
import { createTrace } from '../../lib/trace.js';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Gregorian rule: every 4th year, except century years not divisible by 400. */
export const isLeap = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);

export const monthLength = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** Floor division and a remainder that is never negative, unlike JavaScript's %. */
export const div = (a, b) => Math.floor(a / b);
export const mod = (a, b) => ((a % b) + b) % b;

export function readDate(input) {
  const year = Math.trunc(Number(input.year));
  const month = Math.trunc(Number(input.month));
  const day = Math.trunc(Number(input.day));
  return { year, month, day };
}

/** Null if the date exists in the (proleptic) Gregorian calendar, years 1 to 9999. */
export function dateProblem({ year, month, day }) {
  if (![year, month, day].every(Number.isInteger)) return 'Enter whole numbers.';
  if (year < 1 || year > 9999) return 'Years 1 to 9999 only.';
  if (month < 1 || month > 12) return 'Month must be 1 to 12.';
  if (day < 1 || day > monthLength(year, month)) return `${MONTHS[month - 1]} ${year} has ${monthLength(year, month)} days.`;
  return null;
}

export const dateText = ({ year, month, day }) => `${day} ${MONTHS[month - 1] ?? '?'} ${year}`;

export function makeRun() {
  return createTrace(1500);
}

export function result(trace, weekday, line, extraSummary, note, step = {}) {
  return {
    weekday,
    summary: { Weekday: WEEKDAYS[weekday], ...extraSummary },
    trace: trace.finish({ value: WEEKDAYS[weekday], line, note, ...step }),
  };
}
