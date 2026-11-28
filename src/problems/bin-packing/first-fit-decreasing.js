// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { inputError, result } from './pack.js';
import { firstFit } from './first-fit.js';

export const meta = { id: 'first-fit-decreasing', name: 'First fit decreasing', exact: false };

export const pseudocode = [
  'sort the items from largest to smallest',
  'bins ← empty list',
  'for each item x, largest first:',
  '    for each bin b, oldest first:',
  '        if x fits in b: put x in b; go to the next item',
  '    no bin had room: open a new bin holding x',
  'return the bins',
];

/** Sort the items largest first, then run first fit. Needs the whole list in advance. */
export function solve(input) {
  const err = inputError(input);
  if (err) return { error: err };
  const { rows, capacity } = input;
  const trace = createTrace(1500);
  const order = rows.map((_, i) => i).sort((a, b) => rows[b].size - rows[a].size || a - b);
  trace.push({ line: 1, list: order.map((i) => rows[i].size), listTitle: 'Sorted sizes', note: 'Sort the items so the largest are placed first.' });
  trace.push({ line: 2, note: 'Start with no bins.' });
  const stats = { checks: 0 };
  // firstFit numbers its lines as in first fit; shift them by one for this pseudocode.
  const shifted = { push: (s) => trace.push({ ...s, line: s.line + 1 }) };
  const bins = firstFit(rows, capacity, order, shifted, stats);
  return result(input, bins, trace, 7, { 'Fit checks': stats.checks });
}
