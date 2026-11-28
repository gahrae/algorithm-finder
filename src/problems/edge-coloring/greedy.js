// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { incident, countColours, colourLabels, edgeName, hasLoop, LOOP_ERROR } from './common.js';

export const meta = { id: 'greedy', name: 'Greedy edge colouring (input order)' };

export const pseudocode = [
  'for each edge uv, in the order given:',
  '    colour[uv] ← the smallest colour not on any coloured edge at u or at v',
  'return colour',
];

/** First-fit colouring of the edges in input order. O(E · Δ). */
export function solve(graph) {
  if (hasLoop(graph)) return { error: LOOP_ERROR };
  const inc = incident(graph);
  const colors = new Array(graph.edges.length).fill(-1);
  const trace = createTrace(1500);
  let checks = 0;
  trace.push({ line: 1, edgeColors: [...colors], note: 'Colour the edges one at a time, in the order they were entered.' });
  graph.edges.forEach((e, i) => {
    const used = new Set();
    for (const j of [...inc[e.u], ...inc[e.v]]) {
      checks++;
      if (colors[j] >= 0) used.add(colors[j]);
    }
    let c = 0;
    while (used.has(c)) c++;
    const fresh = c === countColours(colors);
    colors[i] = c;
    trace.push({
      line: 2,
      edge: i,
      edgeColors: [...colors],
      edgeLabel: colourLabels(colors),
      vars: { colours: countColours(colors) },
      note: `${edgeName(graph, i)}: colour ${c + 1}${fresh ? ', a new colour' : ''}.`,
    });
  });
  const k = countColours(colors);
  return {
    colors,
    colours: k,
    summary: { Colours: k, 'Edge checks': checks },
    trace: trace.finish({ line: 3, edgeColors: [...colors], edgeLabel: colourLabels(colors), note: `${k} colour${k === 1 ? '' : 's'}.` }),
  };
}
