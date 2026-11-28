// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { EPS, inputError, drawBins, result, fmt } from './pack.js';

export const meta = { id: 'next-fit', name: 'Next fit', exact: false };

export const pseudocode = [
  'current ← a new empty bin',
  'for each item x, in the given order:',
  '    if x fits in current: put x in current',
  '    else: close current; current ← a new bin holding x',
  'return the bins',
];

/** Keep one bin open. When the next item does not fit, close it for good and open another. O(n). */
export function solve(input) {
  const err = inputError(input);
  if (err) return { error: err };
  const { rows, capacity } = input;
  const trace = createTrace(1500);
  const bins = [];
  let load = 0;
  let checks = 0;
  trace.push({ line: 1, note: 'Start with no bins.' });
  rows.forEach((r, i) => {
    const cur = bins.length - 1;
    checks++;
    if (cur >= 0 && load + r.size <= capacity + EPS) {
      bins[cur].push(i);
      load += r.size;
      trace.push({ line: 3, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i, open: [cur] }), vars: { item: i + 1, size: r.size, load: fmt(load) }, note: `Item ${i + 1} (${r.size}) fits in the open bin #${cur + 1}.` });
    } else {
      bins.push([i]);
      load = r.size;
      trace.push({
        line: 4,
        rowClass: { [i]: 'hot' },
        bins: drawBins(rows, capacity, bins, { current: i, open: [bins.length - 1] }),
        vars: { item: i + 1, size: r.size, bins: bins.length },
        note: cur < 0 ? `Open bin #1 for item ${i + 1}.` : `Item ${i + 1} (${r.size}) does not fit in bin #${cur + 1}, so that bin is closed and bin #${bins.length} opens.`,
      });
    }
  });
  return result(input, bins, trace, 5, { 'Fit checks': checks });
}
