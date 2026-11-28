// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { EPS, inputError, drawBins, result, fmt } from './pack.js';

export const meta = { id: 'first-fit', name: 'First fit', exact: false };

export const pseudocode = [
  'bins ← empty list (every bin stays open)',
  'for each item x, in the given order:',
  '    for each bin b, oldest first:',
  '        if x fits in b: put x in b; go to the next item',
  '    no bin had room: open a new bin holding x',
  'return the bins',
];

/** Pack items into `bins` in the order given, trying the oldest bin first. Shared with first fit decreasing. */
export function firstFit(rows, capacity, order, trace, stats) {
  const bins = [];
  const loads = [];
  for (const i of order) {
    const x = rows[i].size;
    let placed = -1;
    for (let j = 0; j < bins.length; j++) {
      stats.checks++;
      if (loads[j] + x <= capacity + EPS) {
        placed = j;
        break;
      }
    }
    if (placed >= 0) {
      bins[placed].push(i);
      loads[placed] += x;
      trace.push({ line: 4, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { item: i + 1, size: x, bin: placed + 1, load: fmt(loads[placed]), 'fit checks': stats.checks }, note: `Item ${i + 1} (${x}) goes in bin #${placed + 1}, the first with room.` });
    } else {
      bins.push([i]);
      loads.push(x);
      trace.push({ line: 5, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { item: i + 1, size: x, bins: bins.length, 'fit checks': stats.checks }, note: bins.length === 1 ? `Open bin #1 for item ${i + 1}.` : `Item ${i + 1} (${x}) fits in none of the ${bins.length - 1} bins, so bin #${bins.length} opens.` });
    }
  }
  return bins;
}

/** Every bin stays open; each item goes into the first bin with room. */
export function solve(input) {
  const err = inputError(input);
  if (err) return { error: err };
  const { rows, capacity } = input;
  const trace = createTrace(1500);
  const stats = { checks: 0 };
  trace.push({ line: 1, note: 'Start with no bins.' });
  const bins = firstFit(rows, capacity, rows.map((_, i) => i), trace, stats);
  return result(input, bins, trace, 6, { 'Fit checks': stats.checks });
}
