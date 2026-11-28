// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { incident, maxDegree, countColours, colourLabels, edgeName, hasLoop, LOOP_ERROR } from './common.js';

export const meta = { id: 'backtracking', name: 'Exact backtracking', exact: true, maxSteps: 300_000 };

export const pseudocode = [
  'order ← the edges, those at the busiest vertices first; best ← none; Δ ← largest degree',
  'try(i, used):  // edges before position i are coloured with colours 1..used',
  '    if used ≥ size of best: give up on this branch',
  '    if i = m: best ← this colouring; stop everything if best uses Δ colours; return',
  '    for each colour c in 1..used + 1 not on an edge touching order[i]:',
  '        colour order[i] with c; try(i + 1, max(used, c)); uncolour it',
  'try(0, 0); return best',
];

/**
 * Depth-first search for an edge colouring with as few colours as possible.
 * Stops early when it reaches Δ colours, since no colouring can use fewer.
 */
export function solve(graph) {
  if (hasLoop(graph)) return { error: LOOP_ERROR };
  const m = graph.edges.length;
  const inc = incident(graph);
  const D = maxDegree(graph);
  const load = (i) => inc[graph.edges[i].u].length + inc[graph.edges[i].v].length;
  const order = graph.edges.map((_, i) => i).sort((a, b) => load(b) - load(a) || a - b);
  const colors = new Array(m).fill(-1);
  const trace = createTrace(1500);
  let best = null;
  let bestK = m + 1;
  let steps = 0;
  let stopped = false;
  let done = false;
  trace.push({ line: 1, edgeColors: [...colors], vars: { Δ: D }, note: `No colouring can use fewer than Δ = ${D} colours, so the search stops if it finds ${D}.` });

  function tryAt(i, used) {
    if (stopped || done) return;
    if (++steps > meta.maxSteps) {
      stopped = true;
      return;
    }
    if (used >= bestK) return;
    if (i === m) {
      best = [...colors];
      bestK = used;
      if (used <= D) done = true;
      trace.push({ line: 4, edgeColors: [...colors], edgeLabel: colourLabels(colors), vars: { best: bestK, steps }, note: `Found a colouring with ${used} colours${done ? ', which equals Δ: it must be the minimum' : '. Now look only for fewer'}.` });
      return;
    }
    const id = order[i];
    const e = graph.edges[id];
    for (let c = 0; c <= used && c + 1 < bestK; c++) {
      let clash = false;
      for (const j of inc[e.u]) if (colors[j] === c) clash = true;
      for (const j of inc[e.v]) if (colors[j] === c) clash = true;
      if (clash) continue;
      colors[id] = c;
      trace.push({ line: 6, edge: id, edgeColors: [...colors], edgeLabel: colourLabels(colors), vars: { best: best ? bestK : '–', steps }, note: `Try colour ${c + 1} on ${edgeName(graph, id)}.` });
      tryAt(i + 1, Math.max(used, c + 1));
      colors[id] = -1;
      if (stopped || done) return;
    }
  }
  tryAt(0, 0);
  if (stopped) return { error: `Stopped after ${meta.maxSteps.toLocaleString()} search steps without proving the minimum.` };
  const k = countColours(best);
  return {
    colors: best,
    colours: k,
    summary: { Colours: k, 'Search steps': steps },
    trace: trace.finish({ line: 7, edgeColors: [...best], edgeLabel: colourLabels(best), vars: { Δ: D, steps }, note: `Minimum: ${k} colour${k === 1 ? '' : 's'} (Δ = ${D}), after ${steps.toLocaleString()} search steps.` }),
  };
}
