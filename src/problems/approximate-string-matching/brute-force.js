// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, summary } from './common.js';

export const meta = { id: 'brute-force', name: 'Brute force (edit distance to every substring)' };

export const pseudocode = [
  'for each text position e (where a match would end):',
  '    for each start s with e − s + 1 ≤ m + k   (a longer piece needs more than k deletions):',
  '        d ← edit distance between P and T[s..e]   (full table, (m + 1) × (e − s + 2) cells)',
  '        keep the smallest d',
  '    if the smallest d ≤ k: report a match ending at e',
  'return the reported positions',
];

/** Edit distance between a and b by the standard table; counts its cells. */
function editDistance(a, b, counter) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      counter.cells++;
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Tries every substring that could be close enough: O(n (m + k)² m) time. */
export function solve({ text = '', pattern = '', k = 0 }) {
  const m = pattern.length;
  const trace = createTrace(1500);
  const counter = { cells: 0 };
  const ends = [];
  let best = m; // the empty substring is always m edits away
  trace.push({ line: 1, rows: rows(text, pattern), vars: { m, k }, note: `For every end position, compare the pattern with each substring of up to ${m + k} characters ending there.` });
  for (let e = 0; e < text.length; e++) {
    let here = m;
    let from = e + 1;
    for (let s = e; s >= Math.max(0, e + 1 - (m + k)); s--) {
      const d = editDistance(pattern, text.slice(s, e + 1), counter);
      if (d < here) {
        here = d;
        from = s;
      }
    }
    best = Math.min(best, here);
    const hit = here <= k;
    if (hit) ends.push(e);
    trace.push({
      line: hit ? 5 : 4,
      rows: rows(text, pattern, { ends, current: e, span: from <= e ? [from, e] : null }),
      vars: { e: e + 1, 'smallest d': here, cells: counter.cells },
      note: hit ? `T[${from + 1}..${e + 1}] is ${here} edit${here === 1 ? '' : 's'} from the pattern: a match.` : `The closest substring ending here is ${here} edits away.`,
    });
  }
  return {
    ends,
    best,
    summary: summary(ends, best, k, counter.cells),
    trace: trace.finish({ line: 6, rows: rows(text, pattern, { ends }), vars: { cells: counter.cells }, note: `${ends.length} match${ends.length === 1 ? '' : 'es'} after ${counter.cells} table cells across all the substrings.` }),
  };
}
