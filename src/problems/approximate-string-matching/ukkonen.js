// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, table, summary } from './common.js';

export const meta = { id: 'ukkonen', name: "Ukkonen's cut-off" };

export const pseudocode = [
  'C[i] ← i for i = 0 … m;  last ← min(k, m)   (last = lowest row whose value is ≤ k)',
  'for each text position j = 1 … n:',
  '    for i = 1 … min(last + 1, m):   (rows below last + 1 are known to be > k)',
  '        if P[i] = T[j]: C′[i] ← C[i − 1]   else C′[i] ← 1 + min(C[i − 1], C[i], C′[i − 1])   (treat rows below last as k + 1)',
  '    last ← min(last + 1, m);  while last > 0 and C′[last] > k: last ← last − 1',
  '    C ← C′;  if last = m: report a match ending at j',
  'return the reported positions',
];

/**
 * Same table as Sellers' method, but each column is only filled down to the
 * last cell that can still be within k edits. Expected O(kn) time on random text.
 */
export function solve({ text = '', pattern = '', k = 0 }) {
  const m = pattern.length;
  const cap = k + 1;
  const trace = createTrace(1500);
  let col = Array.from({ length: m + 1 }, (_, i) => Math.min(i, cap));
  let last = Math.min(k, m);
  // For the drawing: only the cells actually computed are shown.
  const cols = [Array.from({ length: m + 1 }, (_, i) => i)];
  const ends = [];
  let best = m;
  let cells = 0;
  const title = 'C[i] after each text character; blank cells were never computed';
  trace.push({ line: 1, rows: rows(text, pattern), table: table(text, pattern, cols, 0, k, title), vars: { m, k, last }, note: `Rows 0 to ${last} start within ${k} edits; the rest are skipped until they could matter.` });
  for (let j = 0; j < text.length; j++) {
    const top = Math.min(last + 1, m);
    const next = [0];
    const shown = [0];
    for (let i = 1; i <= top; i++) {
      const up = i > last ? cap : col[i];
      const v = pattern[i - 1] === text[j] ? col[i - 1] : 1 + Math.min(col[i - 1], up, next[i - 1]);
      next[i] = Math.min(v, cap);
      shown[i] = next[i];
      cells++;
    }
    for (let i = top + 1; i <= m; i++) next[i] = cap;
    last = top;
    while (last > 0 && next[last] > k) last--;
    col = next;
    cols.push(shown);
    const hit = last === m;
    if (hit) {
      ends.push(j);
      best = Math.min(best, col[m]);
    }
    trace.push({
      line: hit ? 6 : 5,
      rows: rows(text, pattern, { ends, current: j }),
      table: table(text, pattern, cols, j + 1, k, title),
      vars: { j: j + 1, 'rows filled': top, last, cells },
      note: hit ? `The last active row reached m: a match ends at text position ${j + 1}.` : `Filled ${top} of ${m} rows; the lowest row within ${k} edits is now ${last}.`,
    });
  }
  return {
    ends,
    best,
    summary: summary(ends, best, k, cells),
    trace: trace.finish({ line: 7, rows: rows(text, pattern, { ends }), table: table(text, pattern, cols, text.length, k, title), vars: { cells }, note: `${ends.length} match${ends.length === 1 ? '' : 'es'} after computing ${cells} of the ${m * text.length} cells.` }),
  };
}
