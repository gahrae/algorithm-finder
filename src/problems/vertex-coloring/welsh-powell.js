// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { greedyInOrder, countColours, colourLabels, neighbours } from './common.js';

export const meta = { id: 'welsh-powell', name: 'Largest degree first (Welsh–Powell)' };

export const pseudocode = [
  'order ← the vertices sorted by degree, largest first (ties keep input order)',
  'for each vertex v in order:',
  '    colour[v] ← the smallest colour no coloured neighbour of v has',
  'return colour',
];

/** Greedy colouring with a static largest-degree-first order. O(V log V + E). */
export function solve(graph) {
  const trace = createTrace(1500);
  const nb = neighbours(graph);
  const order = graph.nodes.map((_, i) => i).sort((a, b) => nb[b].size - nb[a].size || a - b);
  trace.push({
    line: 1,
    colors: order.map(() => -1),
    nodeLabel: Object.fromEntries(order.map((v) => [v, `deg ${nb[v].size}`])),
    note: 'Sort the vertices so the ones with the most neighbours come first.',
  });
  const { colors, checks } = greedyInOrder(graph, order, trace, { why: (v) => ` (degree ${nb[v].size})` });
  const k = countColours(colors);
  return {
    colors,
    colours: k,
    summary: { Colours: k, 'Neighbour checks': checks },
    trace: trace.finish({ line: 4, colors: [...colors], nodeLabel: colourLabels(colors), note: `${k} colour${k === 1 ? '' : 's'}.` }),
  };
}
