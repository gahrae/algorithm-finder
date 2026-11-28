// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, matrixTable, result } from './common.js';

export const meta = { id: 'brute-force', name: 'Exhaustive search (branch and bound)' };

export const MAX_N = 12;

export const pseudocode = [
  'best ← n (worse than any real ordering)',
  'place vertices in positions 1, 2, … one at a time, trying every unplaced vertex:',
  '    if an edge to an already placed vertex would be ≥ best long, abandon this branch',
  '    when all n are placed: best ← the bandwidth of this ordering; remember it',
  '    stop early if best = ⌈(largest degree) / 2⌉, since no ordering can beat that',
  'return the best ordering found',
];

/** Tries every ordering, cutting off partial orderings that cannot beat the best so far. */
export function solve(g) {
  const n = g.nodes.length;
  if (n > MAX_N) return { error: `Exhaustive search is limited to ${MAX_N} vertices here; ${n} would mean up to ${n}! orderings.` };
  const trace = createTrace(1500);
  const adj = neighbours(g);
  const lab = (v) => g.nodes[v].label ?? String(v);
  let best = Math.max(n, 1);
  let bestOrder = [...Array(n).keys()];
  let nodes = 0;
  let pruned = 0;
  const lower = Math.ceil(Math.max(0, ...adj.map((s) => s.size)) / 2);
  let stop = false;
  const pos = new Array(n).fill(-1);
  const order = [];
  function place(p) {
    if (p === n) {
      let b = 0;
      adj.forEach((ns, u) => ns.forEach((v) => (b = Math.max(b, Math.abs(pos[u] - pos[v])))));
      if (b < best) {
        best = b;
        if (best <= lower) stop = true;
        bestOrder = [...order];
        trace.push({ line: 4, order: [...order], settled: [...order], table: matrixTable(g, adj, order, 'Best ordering so far'), vars: { best, 'partial orderings': nodes, 'cut off': pruned }, note: `New best: bandwidth ${b}.` });
      }
      return;
    }
    for (let v = 0; v < n && !stop; v++) {
      if (pos[v] >= 0) continue;
      nodes++;
      let ok = true;
      for (const w of adj[v]) if (pos[w] >= 0 && p - pos[w] >= best) ok = false;
      // Also cut if a placed vertex has an unplaced neighbour that can no longer be close enough.
      if (ok) for (const u of order) if (p - pos[u] >= best - 1 && [...adj[u]].some((w) => pos[w] < 0 && w !== v)) ok = false;
      if (!ok) {
        pruned++;
        continue;
      }
      pos[v] = p;
      order.push(v);
      place(p + 1);
      order.pop();
      pos[v] = -1;
    }
  }
  if (n) place(0);
  else best = 0;
  const res = result(g, adj, bestOrder, { 'Partial orderings tried': nodes });
  res.trace = trace.finish({ line: 6, order: bestOrder, settled: bestOrder, table: matrixTable(g, adj, bestOrder), vars: { 'partial orderings': nodes, 'cut off': pruned }, note: n ? `Smallest possible bandwidth: ${res.bandwidth} (${nodes.toLocaleString()} partial orderings tried${bestOrder.length ? `, first ${lab(bestOrder[0])}` : ''}).` : 'An empty graph has nothing to order.' });
  return res;
}
