// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { EPS, inputError, drawBins, result, fmt } from './pack.js';

export const meta = { id: 'best-fit', name: 'Best fit', exact: false };

export const pseudocode = [
  'bins ← empty list (every bin stays open)',
  'for each item x, in the given order:',
  '    b ← the fullest bin that still has room for x',
  '    if there is such a bin: put x in b',
  '    else: open a new bin holding x',
  'return the bins',
];

/** Every bin stays open; each item goes into the fullest bin it fits in, leaving the least space. */
export function solve(input) {
  const err = inputError(input);
  if (err) return { error: err };
  const { rows, capacity } = input;
  const trace = createTrace(1500);
  const bins = [];
  const loads = [];
  let checks = 0;
  trace.push({ line: 1, note: 'Start with no bins.' });
  rows.forEach((r, i) => {
    const x = r.size;
    let best = -1;
    for (let j = 0; j < bins.length; j++) {
      checks++;
      if (loads[j] + x <= capacity + EPS && (best === -1 || loads[j] > loads[best] + EPS)) best = j;
    }
    if (best >= 0) {
      bins[best].push(i);
      loads[best] += x;
      trace.push({ line: 4, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { item: i + 1, size: x, bin: best + 1, 'space left': fmt(capacity - loads[best]), 'fit checks': checks }, note: `Item ${i + 1} (${x}) goes in bin #${best + 1}, the fullest bin with room; ${fmt(capacity - loads[best])} is left.` });
    } else {
      bins.push([i]);
      loads.push(x);
      trace.push({ line: 5, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { item: i + 1, size: x, bins: bins.length, 'fit checks': checks }, note: bins.length === 1 ? `Open bin #1 for item ${i + 1}.` : `Item ${i + 1} (${x}) fits in no open bin, so bin #${bins.length} opens.` });
    }
  });
  return result(input, bins, trace, 6, { 'Fit checks': checks });
}
