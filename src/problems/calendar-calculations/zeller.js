// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readDate, dateProblem, div, makeRun, result, dateText } from './dates.js';

export const meta = { id: 'zeller', name: "Zeller's congruence" };

export const pseudocode = [
  'if the month is January or February: count it as month 13 or 14 of the previous year',
  'K ← year mod 100; J ← year div 100',
  'h ← (q + ⌊13(m + 1)/5⌋ + K + ⌊K/4⌋ + ⌊J/4⌋ + 5J) mod 7',
  'return h (0 = Saturday, 1 = Sunday, …, 6 = Friday)',
];

/** One formula, Gregorian calendar. Uses +5J instead of −2J so the total is never negative. */
export function solve(input) {
  const date = readDate(input);
  const bad = dateProblem(date);
  if (bad) return { error: bad };
  const trace = makeRun();
  let { year: y, month: m } = date;
  const q = date.day;
  if (m < 3) {
    m += 12;
    y -= 1;
  }
  trace.push({ line: 1, value: `month ${m} of ${y}`, caption: date.month < 3 ? `${dateText(date)} counts as day ${q} of month ${m} of year ${y}.` : 'March to December keep their month number and year.', note: 'The year is taken to start in March, so the leap day falls at its end.' });
  const K = y % 100;
  const J = div(y, 100);
  trace.push({ line: 2, value: `K = ${K}, J = ${J}`, caption: 'Year of the century and zero-based century.', vars: { K, J } });
  const terms = [q, div(13 * (m + 1), 5), K, div(K, 4), div(J, 4), 5 * J];
  const total = terms.reduce((a, b) => a + b, 0);
  const h = total % 7;
  trace.push({
    line: 3,
    value: `${terms.join(' + ')} = ${total}`,
    items: [
      { text: `q = ${terms[0]}` },
      { text: `⌊13(m+1)/5⌋ = ${terms[1]}` },
      { text: `K = ${terms[2]}` },
      { text: `⌊K/4⌋ = ${terms[3]}` },
      { text: `⌊J/4⌋ = ${terms[4]}` },
      { text: `5J = ${terms[5]}` },
    ],
    caption: `${total} mod 7 = ${h}`,
    vars: { h },
  });
  const weekday = (h + 6) % 7; // Zeller's 0 = Saturday; ours 0 = Sunday
  return result(trace, weekday, 4, { 'Loop steps': 0 }, `h = ${h}, which Zeller numbers from Saturday.`, { caption: dateText(date) });
}
