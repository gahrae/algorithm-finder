// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, rows, summary } from './common.js';

export const meta = { id: 'kmp', name: 'Knuth–Morris–Pratt' };

export const pseudocode = [
  'fail[j] ← length of the longest proper prefix of P[0..j] that is also its suffix   (for every j)',
  'j ← 0',
  'for i ← 0 to n − 1:',
  '    while j > 0 and T[i] ≠ P[j]: j ← fail[j − 1]   (slide the pattern; never move back in T)',
  '    if T[i] = P[j]: j ← j + 1',
  '    if j = m: report a match at i − m + 1; j ← fail[j − 1]',
  'return the matches',
];

/** Prefix (failure) function of the pattern, O(m). */
export function failure(pattern, c) {
  const fail = new Array(pattern.length).fill(0);
  let k = 0;
  for (let j = 1; j < pattern.length; j++) {
    while (k > 0 && (c.comparisons++, pattern[j] !== pattern[k])) k = fail[k - 1];
    c.comparisons++;
    if (pattern[j] === pattern[k]) k++;
    fail[j] = k;
  }
  return fail;
}

/** Reads each text character once and never backs up: O(n + m). */
export function solve({ text, pattern }) {
  const n = text.length;
  const m = pattern.length;
  const trace = createTrace(1500);
  const c = makeCounter();
  const found = [];
  if (m === 0) return { found, summary: summary(found, c), trace: trace.finish({ line: 7, rows: rows(text, pattern, 0), note: 'An empty pattern is not searched for.' }) };
  const fail = failure(pattern, c);
  const table = { title: 'Failure function', rows: ['P[j]', 'fail[j]'], cols: [...pattern].map((_, j) => j), cells: [[...pattern], fail] };
  trace.push({ line: 1, rows: rows(text, pattern, 0), table, note: 'fail[j] says how far the pattern can slide after a mismatch without missing a match.' });
  let j = 0;
  for (let i = 0; i < n; i++) {
    while (j > 0) {
      c.comparisons++;
      if (text[i] === pattern[j]) break;
      trace.push({ line: 4, rows: rows(text, pattern, i - j, { compared: { [i]: 'bad' }, found }), table: mark(table, j - 1), vars: { i, j, comparisons: c.comparisons }, note: `${text[i]} ≠ ${pattern[j]}: slide so that ${fail[j - 1]} character${fail[j - 1] === 1 ? '' : 's'} still match.` });
      j = fail[j - 1];
    }
    if (j === 0) c.comparisons++;
    if (text[i] === pattern[j]) j++;
    if (j === m) {
      found.push(i - m + 1);
      trace.push({ line: 6, rows: rows(text, pattern, i - m + 1, { compared: { [i]: 'good' }, found }), table, vars: { i, j, comparisons: c.comparisons }, note: `Match at ${i - m + 1}.` });
      j = fail[j - 1];
    } else {
      trace.push({ line: 5, rows: rows(text, pattern, i - j + (text[i] === pattern[j - 1] && j > 0 ? 1 : 0) - (j > 0 ? 1 : 0), { compared: { [i]: j > 0 && text[i] === pattern[j - 1] ? 'good' : 'bad' }, found }), table, vars: { i, j, comparisons: c.comparisons }, note: j > 0 ? `${j} character${j === 1 ? '' : 's'} of the pattern matched so far.` : `${text[i]} doesn't start the pattern.` });
    }
  }
  return { found, summary: summary(found, c), trace: trace.finish({ line: 7, rows: rows(text, pattern, Math.max(0, n - m), { found }), table, vars: { comparisons: c.comparisons }, note: `${found.length} match${found.length === 1 ? '' : 'es'} with ${c.comparisons} character comparisons, including building the failure function.` }) };
}

function mark(table, j) {
  return { ...table, marks: { [`1,${j}`]: 'hot' } };
}
