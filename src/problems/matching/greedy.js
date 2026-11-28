// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { label, matchingView, result } from './common.js';

export const meta = { id: 'greedy', name: 'Greedy maximal matching' };

export const pseudocode = [
  'M ← empty',
  'for each edge u – v, in the order given:',
  '    if u and v are both unmatched: add u – v to M',
  'return M',
];

/** One pass over the edges: O(E). The result is maximal, not always maximum. */
export function solve(graph) {
  const n = graph.nodes.length;
  const mate = new Array(n).fill(-1);
  const trace = createTrace(1500);
  let examined = 0;
  trace.push({ line: 1, ...matchingView(graph, mate), note: 'Start with no edges matched.' });
  graph.edges.forEach((e, id) => {
    examined++;
    const take = e.u !== e.v && mate[e.u] === -1 && mate[e.v] === -1;
    if (take) {
      mate[e.u] = e.v;
      mate[e.v] = e.u;
    }
    trace.push({
      line: take ? 3 : 2,
      edge: id,
      ...matchingView(graph, mate),
      note: take
        ? `${label(graph, e.u)} and ${label(graph, e.v)} are both free: match them.`
        : `Skip ${label(graph, e.u)} – ${label(graph, e.v)}: ${e.u === e.v ? 'a loop cannot be matched' : 'an end is already matched'}.`,
    });
  });
  const res = result(graph, mate, { examined }, trace, '', 4);
  res.trace.steps[res.trace.steps.length - 1].note = `Done: ${res.size} pairs. No edge has two free ends, so this matching is maximal, though maybe not the largest.`;
  return res;
}
