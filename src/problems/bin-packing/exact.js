// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { EPS, inputError, lowerBound, drawBins, result } from './pack.js';
import { firstFit } from './first-fit.js';

export const meta = { id: 'exact', name: 'Exact search (branch and bound)', exact: true, maxN: 24, maxNodes: 2_000_000 };

export const pseudocode = [
  'best ← the first fit decreasing packing; k ← the lower bound',
  'while k < number of bins in best:',
  '    try to place the items, largest first, into at most k bins:',
  '        put the next item in each bin with room, skipping bins with the same load',
  '        or open a new bin if fewer than k are in use',
  '        if every item is placed: best ← this packing; stop',
  '    if no placement works: k ← k + 1',
  'return best (no packing with fewer bins exists)',
];

/**
 * Prove the smallest number of bins by search. Start from the lower bound
 * ceil(total / capacity) and ask "do the items fit in k bins?" for k = bound,
 * bound + 1, ... until the answer is yes, or k reaches first fit decreasing's
 * count, which is then optimal. Exponential in the worst case.
 */
export function solve(input) {
  const err = inputError(input);
  if (err) return { error: err };
  const { rows, capacity } = input;
  const n = rows.length;
  if (n > meta.maxN) return { error: `Exact search is limited to ${meta.maxN} items here (${n} given).` };
  const trace = createTrace(1500);
  const order = rows.map((_, i) => i).sort((a, b) => rows[b].size - rows[a].size || a - b);
  let best = firstFit(rows, capacity, order, { push() {} }, { checks: 0 });
  let k = lowerBound(input);
  let nodes = 0;
  let tooBig = false;
  trace.push({ line: 1, bins: drawBins(rows, capacity, best), vars: { 'upper (FFD)': best.length, 'lower bound': k }, note: `First fit decreasing uses ${best.length} bins; no packing can use fewer than ${k}.` });

  const bins = [];
  const loads = [];
  function place(p) {
    if (p === n) return true;
    if (++nodes > meta.maxNodes) {
      tooBig = true;
      return false;
    }
    const i = order[p];
    const x = rows[i].size;
    const tried = new Set();
    for (let j = 0; j < bins.length; j++) {
      if (loads[j] + x > capacity + EPS) continue;
      const key = Math.round(loads[j] * 1e6);
      if (tried.has(key)) continue; // a bin with the same load gives the same subproblem
      tried.add(key);
      bins[j].push(i);
      loads[j] += x;
      trace.push({ line: 4, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { k, nodes }, note: `Try item ${i + 1} (${x}) in bin #${j + 1}.` });
      if (place(p + 1)) return true;
      bins[j].pop();
      loads[j] -= x;
      if (tooBig) return false;
    }
    if (bins.length < k) {
      bins.push([i]);
      loads.push(x);
      trace.push({ line: 5, rowClass: { [i]: 'hot' }, bins: drawBins(rows, capacity, bins, { current: i }), vars: { k, nodes }, note: `Open bin #${bins.length} for item ${i + 1} (${x}).` });
      if (place(p + 1)) return true;
      bins.pop();
      loads.pop();
    }
    return false;
  }

  while (k < best.length) {
    trace.push({ line: 3, vars: { k, nodes }, note: `Can the items fit in ${k} bins?` });
    bins.length = 0;
    loads.length = 0;
    if (place(0)) {
      best = bins.map((b) => [...b]);
      trace.push({ line: 6, bins: drawBins(rows, capacity, best), vars: { k, nodes }, note: `Yes: every item placed in ${k} bins.` });
      break;
    }
    if (tooBig) return { error: `Search stopped after ${meta.maxNodes.toLocaleString()} nodes without a proof. Try fewer items.` };
    trace.push({ line: 7, vars: { k, nodes }, note: `No: ${k} bins are not enough.` });
    k++;
  }
  return result(input, best, trace, 8, { 'Search nodes': nodes }, `Optimal: ${best.length} bins, proved after ${nodes} search nodes.`);
}
