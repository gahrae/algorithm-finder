// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { greedyInOrder, countColours, colourLabels } from './common.js';

export const meta = { id: 'greedy', name: 'Greedy colouring (input order)' };

export const pseudocode = [
  'order ← the vertices as given',
  'for each vertex v in order:',
  '    colour[v] ← the smallest colour no coloured neighbour of v has',
  'return colour',
];

/** First-fit colouring in input order. O(V + E). */
export function solve(graph) {
  const trace = createTrace(1500);
  const order = graph.nodes.map((_, i) => i);
  trace.push({ line: 1, colors: order.map(() => -1), note: 'Take the vertices in the order they were entered.' });
  const { colors, checks } = greedyInOrder(graph, order, trace);
  const k = countColours(colors);
  return {
    colors,
    colours: k,
    summary: { Colours: k, 'Neighbour checks': checks },
    trace: trace.finish({ line: 4, colors: [...colors], nodeLabel: colourLabels(colors), note: `${k} colour${k === 1 ? '' : 's'}.` }),
  };
}
