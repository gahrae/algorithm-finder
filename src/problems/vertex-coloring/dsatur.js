// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, firstFree, countColours, colourLabels, label } from './common.js';

export const meta = { id: 'dsatur', name: 'DSatur (Brélaz)' };

export const pseudocode = [
  'while some vertex is uncoloured:',
  '    v ← the uncoloured vertex whose neighbours use the most different colours',
  '        (ties: most uncoloured neighbours, then input order)',
  '    colour[v] ← the smallest colour no coloured neighbour of v has',
  'return colour',
];

/** Greedy colouring that always picks the most constrained vertex next. O(V² + E) here. */
export function solve(graph) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const colors = new Array(n).fill(-1);
  const seen = nb.map(() => new Set()); // colours among each vertex's neighbours
  const trace = createTrace(1500);
  const order = [];
  let scans = 0;
  for (let step = 0; step < n; step++) {
    let best = -1;
    let bestSat = -1;
    let bestDeg = -1;
    for (let v = 0; v < n; v++) {
      if (colors[v] >= 0) continue;
      scans++;
      const sat = seen[v].size;
      let deg = 0;
      for (const w of nb[v]) if (colors[w] < 0) deg++;
      if (sat > bestSat || (sat === bestSat && deg > bestDeg)) {
        best = v;
        bestSat = sat;
        bestDeg = deg;
      }
    }
    const c = firstFree(nb, colors, best);
    const fresh = c === countColours(colors);
    colors[best] = c;
    order.push(best);
    for (const w of nb[best]) seen[w].add(c);
    const sat = {};
    for (let v = 0; v < n; v++) if (colors[v] < 0) sat[v] = `sat ${seen[v].size}`;
    trace.push({
      line: 4,
      current: best,
      colors: [...colors],
      nodeLabel: { ...colourLabels(colors), ...sat },
      order: [...order],
      vars: { saturation: bestSat, colours: countColours(colors) },
      note: `${label(graph, best)} sees ${bestSat} different colour${bestSat === 1 ? '' : 's'}: give it colour ${c + 1}${fresh ? ' (new)' : ''}.`,
    });
  }
  const k = countColours(colors);
  return {
    colors,
    colours: k,
    summary: { Colours: k, 'Vertices scanned': scans },
    trace: trace.finish({ line: 5, colors: [...colors], nodeLabel: colourLabels(colors), note: `${k} colour${k === 1 ? '' : 's'}.` }),
  };
}
