// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows } from './common.js';

export const meta = { id: 'builtin-indexof', name: 'String indexOf', everyday: true };

export const pseudocode = [
  'let s = text.indexOf(pattern)   (−1 if it is not there)',
  'while s ≠ −1:',
  '    report a match at s',
  '    s = text.indexOf(pattern, s + 1)   (search again from just after it)',
  'return the matches',
];

/** JavaScript's own substring search, called once per match. Not an algorithm of its own. */
export function solve({ text, pattern }) {
  const trace = createTrace(1500);
  const found = [];
  if (!pattern) return { found, summary: { Matches: 0 }, trace: trace.finish({ line: 5, rows: rows(text, pattern, 0), note: 'An empty pattern is not searched for (indexOf would match it everywhere).' }) };
  let s = text.indexOf(pattern);
  trace.push({ line: 1, rows: rows(text, pattern, Math.max(0, s), { found }), vars: { s }, note: s >= 0 ? `First match at ${s}.` : 'indexOf returns −1: no match.' });
  let calls = 1;
  while (s !== -1) {
    found.push(s);
    trace.push({ line: 3, rows: rows(text, pattern, s, { found }), vars: { s }, note: `Match at ${s}.` });
    s = text.indexOf(pattern, s + 1);
    calls++;
    trace.push({ line: 4, rows: rows(text, pattern, s >= 0 ? s : found.at(-1), { found }), vars: { s }, note: s >= 0 ? `Searching again from ${found.at(-1) + 1} finds the next match at ${s}.` : `Searching again from ${found.at(-1) + 1} returns −1: no more matches.` });
  }
  return { found, summary: { Matches: found.length, 'indexOf calls': calls }, trace: trace.finish({ line: 5, rows: rows(text, pattern, found.at(-1) ?? 0, { found }), note: `${found.length} match${found.length === 1 ? '' : 'es'} with ${calls} call${calls === 1 ? '' : 's'} to indexOf.` }) };
}
