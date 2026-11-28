// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { cuthillMcKee } from './cuthill-mckee-core.js';
import { neighbours, matrixTable, result, fillIn } from './common.js';

export const meta = { id: 'reverse-cuthill-mckee', name: 'Reverse Cuthill–McKee' };

export const pseudocode = [
  'start ← an unnumbered vertex of lowest degree; number it next',
  'for each numbered vertex v, in the order they were numbered:',
  "    number v's unnumbered neighbours next, lowest degree first",
  'if some vertices are still unnumbered (another component), go back to line 1',
  'reverse the numbering: the last vertex numbered comes first',
  'return the numbering',
];

/** Cuthill–McKee, then read the order backwards. */
export function solve(g) {
  const trace = createTrace(1500);
  const adj = neighbours(g);
  const lab = (v) => g.nodes[v].label ?? String(v);
  const deg = adj.map((s) => s.size);
  const { order: cm } = cuthillMcKee(adj, (e) => {
    const common = { order: e.order, settled: e.order.filter((v) => !e.queue.includes(v)), frontier: e.queue, current: e.v, table: matrixTable(g, adj, e.order, 'Cuthill–McKee order so far') };
    if (e.kind === 'start') trace.push({ ...common, line: 1, note: `Start at ${lab(e.v)}, an unnumbered vertex of lowest degree (${deg[e.v]}).` });
    else trace.push({ ...common, line: 3, note: e.added.length ? `From ${lab(e.v)}: number ${e.added.map((w) => `${lab(w)} (degree ${deg[w]})`).join(', ')}.` : `${lab(e.v)} has no unnumbered neighbours.` });
  });
  const order = [...cm].reverse();
  const res = result(g, adj, order);
  if (order.length) trace.push({ line: 5, order, settled: order, table: matrixTable(g, adj, order, 'Matrix in the reversed order'), note: `Reverse it. The bandwidth stays ${res.bandwidth}, but fill-in goes from ${fillIn(adj, cm)} to ${res.summary['Fill-in']}.` });
  res.trace = trace.finish({ line: 6, order, settled: order, table: matrixTable(g, adj, order), note: order.length ? `Bandwidth ${res.bandwidth}, fill-in ${res.summary['Fill-in']}.` : 'An empty graph has nothing to order.' });
  return res;
}
