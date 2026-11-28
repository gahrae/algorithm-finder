// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, chosenClasses, label } from './common.js';

export const meta = { id: 'dynamic-programming', name: 'Dynamic programming over capacity', exact: true };

export const pseudocode = [
  'best[0][c] ← 0 for every capacity c from 0 to C',
  'for i ← 1 to n:',
  '    for c ← 0 to C:',
  '        best[i][c] ← best[i − 1][c]   (leave item i out)',
  '        if weight[i] ≤ c: best[i][c] ← max(best[i][c], best[i − 1][c − weight[i]] + value[i])',
  'walk back from best[n][C]: item i was taken where best[i][c] ≠ best[i − 1][c]',
  'return the items taken',
];

export const MAX_CELLS = 400000;

/** best[i][c] = most value from the first i items within capacity c. O(nC) time and space. */
export function solve({ rows = [], capacity = 0 }) {
  const n = rows.length;
  const C = capacity;
  if (!Number.isInteger(C) || C < 0 || rows.some((r) => !Number.isInteger(r.weight) || r.weight < 0)) return { error: 'Needs whole-number weights and capacity.' };
  if ((n + 1) * (C + 1) > MAX_CELLS) return { error: `The table would have ${((n + 1) * (C + 1)).toLocaleString()} cells; this demo stops at ${MAX_CELLS.toLocaleString()}.` };
  const trace = createTrace(1500);
  const best = [new Array(C + 1).fill(0)];
  const cols = Array.from({ length: C + 1 }, (_, c) => c);
  const rowLabels = ['none', ...rows.map((_, i) => label(rows, i))];
  const table = (marks = {}) => ({ title: 'best[i][c]: rows are items used so far, columns are capacities', rows: rowLabels.slice(0, best.length), cols, cells: best.map((r) => [...r]), marks });
  const perCell = n * (C + 1) <= 600;
  trace.push({ line: 1, table: table(), note: 'With no items, every capacity is worth 0.' });
  let cells = C + 1;
  for (let i = 1; i <= n; i++) {
    const { weight: w, value: v } = rows[i - 1];
    const row = new Array(C + 1);
    best.push(row);
    for (let c = 0; c <= C; c++) {
      row[c] = best[i - 1][c];
      let took = false;
      if (w <= c && best[i - 1][c - w] + v > row[c]) {
        row[c] = best[i - 1][c - w] + v;
        took = true;
      }
      cells++;
      if (perCell) {
        for (let k = c + 1; k <= C; k++) row[k] = undefined;
        const marks = { [`${i},${c}`]: 'hot', [`${i - 1},${c}`]: 'accent' };
        if (w <= c) marks[`${i - 1},${c - w}`] = 'accent';
        trace.push({ line: took ? 5 : 4, table: table(marks), rowClass: { [i - 1]: 'hot' }, vars: { i, c }, note: took ? `Taking ${label(rows, i - 1)} gives ${best[i - 1][c - w]} + ${v} = ${row[c]}, better than ${best[i - 1][c]} without it.` : w <= c ? `Without ${label(rows, i - 1)} is at least as good: ${row[c]}.` : `${label(rows, i - 1)} (weight ${w}) does not fit in capacity ${c}: keep ${row[c]}.` });
      }
    }
    if (!perCell) trace.push({ line: 3, table: table(), rowClass: { [i - 1]: 'hot' }, vars: { i }, note: `Row ${i} done: with the first ${i} items, capacity ${C} is worth ${row[C]}.` });
  }
  const chosen = [];
  const marks = {};
  let c = C;
  for (let i = n; i >= 1; i--) {
    marks[`${i},${c}`] = 'good';
    if (best[i][c] !== best[i - 1][c]) {
      chosen.push(i - 1);
      c -= rows[i - 1].weight;
    }
  }
  marks[`0,${c}`] = 'good';
  trace.push({ line: 6, table: table(marks), rowClass: chosenClasses(rows, chosen), note: `Walk back from best[${n}][${C}] = ${best[n][C]}: an item was taken wherever the value changes from the row above.` });
  const res = answer(rows, chosen, { 'Table cells': cells }, null);
  res.trace = trace.finish({ line: 7, table: table(marks), rowClass: chosenClasses(rows, chosen), vars: { value: res.value, cells }, note: `Optimal value ${res.value}, from a table of ${cells.toLocaleString()} cells.` });
  return res;
}
