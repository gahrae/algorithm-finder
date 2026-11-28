// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, table, summary } from './common.js';

export const meta = { id: 'sellers', name: 'Dynamic programming (Sellers)' };

export const pseudocode = [
  'C[i] ← i for i = 0 … m   (column for an empty piece of text)',
  'for each text position j = 1 … n:',
  '    C′[0] ← 0   (a match may start anywhere, so the top row stays 0)',
  '    for i = 1 … m:',
  '        if P[i] = T[j]: C′[i] ← C[i − 1]   else C′[i] ← 1 + min(C[i − 1], C[i], C′[i − 1])',
  '    C ← C′;  if C[m] ≤ k: report a match ending at j',
  'return the reported positions',
];

/** Fills the whole m × n table, one text column at a time: O(mn) time, O(m) space. */
export function solve({ text = '', pattern = '', k = 0 }) {
  const m = pattern.length;
  const trace = createTrace(1500);
  let col = Array.from({ length: m + 1 }, (_, i) => i);
  const cols = [col];
  const ends = [];
  let best = m;
  let cells = 0;
  const title = 'C[i] after each text character: smallest edits to match P[1..i] with text ending here';
  trace.push({ line: 1, rows: rows(text, pattern), table: table(text, pattern, cols, 0, k, title), vars: { m, k }, note: 'Before any text is read, matching i pattern characters takes i edits.' });
  for (let j = 0; j < text.length; j++) {
    const next = [0];
    for (let i = 1; i <= m; i++) {
      next[i] = pattern[i - 1] === text[j] ? col[i - 1] : 1 + Math.min(col[i - 1], col[i], next[i - 1]);
      cells++;
    }
    col = next;
    cols.push(col);
    best = Math.min(best, col[m]);
    const hit = col[m] <= k;
    if (hit) ends.push(j);
    trace.push({
      line: hit ? 6 : 5,
      rows: rows(text, pattern, { ends, current: j }),
      table: table(text, pattern, cols, j + 1, k, title),
      vars: { j: j + 1, 'C[m]': col[m], cells },
      note: hit ? `C[m] = ${col[m]} ≤ ${k}: a match ends at text position ${j + 1}.` : `C[m] = ${col[m]}, more than ${k} edits: no match ends here.`,
    });
  }
  return {
    ends,
    best,
    summary: summary(ends, best, k, cells),
    trace: trace.finish({ line: 7, rows: rows(text, pattern, { ends }), table: table(text, pattern, cols, text.length, k, title), vars: { cells }, note: `${ends.length} match${ends.length === 1 ? '' : 'es'} after computing all ${cells} cells (m × n).` }),
  };
}
