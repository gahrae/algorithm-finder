// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { cuthillMcKee } from './cuthill-mckee-core.js';
import { neighbours, matrixTable, result } from './common.js';

export const meta = { id: 'cuthill-mckee', name: 'Cuthill–McKee' };

export const pseudocode = [
  'start ← an unnumbered vertex of lowest degree; number it next',
  'for each numbered vertex v, in the order they were numbered:',
  "    number v's unnumbered neighbours next, lowest degree first",
  'if some vertices are still unnumbered (another component), go back to line 1',
  'return the numbering',
];

/** Breadth-first numbering from a low-degree vertex, neighbours by increasing degree. */
export function solve(g) {
  const trace = createTrace(1500);
  const adj = neighbours(g);
  const lab = (v) => g.nodes[v].label ?? String(v);
  const deg = adj.map((s) => s.size);
  const { order } = cuthillMcKee(adj, (e) => {
    const common = { order: e.order, settled: e.order.filter((v) => !e.queue.includes(v)), frontier: e.queue, current: e.v, table: matrixTable(g, adj, e.order, 'Matrix so far, in the new order') };
    if (e.kind === 'start') trace.push({ ...common, line: 1, note: `Start at ${lab(e.v)}, an unnumbered vertex of lowest degree (${deg[e.v]}).` });
    else trace.push({ ...common, line: 3, note: e.added.length ? `From ${lab(e.v)}: number ${e.added.map((w) => `${lab(w)} (degree ${deg[w]})`).join(', ')}.` : `${lab(e.v)} has no unnumbered neighbours.` });
  });
  const res = result(g, adj, order);
  res.trace = trace.finish({ line: 5, order, settled: order, table: matrixTable(g, adj, order), note: order.length ? `Bandwidth ${res.bandwidth}: no non-zero is more than ${res.bandwidth} places from the diagonal.` : 'An empty graph has nothing to order.' });
  return res;
}
