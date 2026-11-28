// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, countColours, colourLabels, label } from './common.js';

export const meta = { id: 'backtracking', name: 'Exact backtracking (branch and bound)', exact: true, maxSteps: 500_000 };

export const pseudocode = [
  'order ← the vertices, largest degree first; best ← no colouring yet',
  'try(i, used):  // vertices before position i are coloured with colours 1..used',
  '    if used ≥ size of best: give up on this branch',
  '    if i = n: best ← this colouring; return',
  '    for each colour c in 1..used + 1 not used by a neighbour of order[i]:',
  '        colour order[i] with c; try(i + 1, max(used, c)); uncolour it',
  'try(0, 0); return best',
];

/**
 * Depth-first search over colourings with a bound: never open a colour the
 * best colouring so far could beat. Exponential in the worst case, so it stops
 * after meta.maxSteps search steps.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const order = graph.nodes.map((_, i) => i).sort((a, b) => nb[b].size - nb[a].size || a - b);
  const colors = new Array(n).fill(-1);
  const trace = createTrace(1500);
  let best = null;
  let bestK = n + 1;
  let steps = 0;
  let stopped = false;
  trace.push({ line: 1, colors: [...colors], note: 'Order the vertices by degree. No colouring found yet.' });

  function tryAt(i, used) {
    if (stopped) return;
    if (++steps > meta.maxSteps) {
      stopped = true;
      return;
    }
    if (used >= bestK) return;
    if (i === n) {
      best = [...colors];
      bestK = used;
      trace.push({ line: 4, colors: [...colors], nodeLabel: colourLabels(colors), vars: { best: bestK, steps }, note: `Found a colouring with ${used} colour${used === 1 ? '' : 's'}. Now look only for fewer.` });
      return;
    }
    const v = order[i];
    for (let c = 0; c <= used && c + 1 < bestK; c++) {
      let clash = false;
      for (const w of nb[v]) if (colors[w] === c) clash = true;
      if (clash) continue;
      colors[v] = c;
      trace.push({ line: 6, current: v, colors: [...colors], nodeLabel: colourLabels(colors), vars: { best: best ? bestK : '–', steps }, note: `Try colour ${c + 1} on ${label(graph, v)}.` });
      tryAt(i + 1, Math.max(used, c + 1));
      colors[v] = -1;
      if (stopped) return;
    }
  }
  tryAt(0, 0);
  if (stopped) return { error: `Stopped after ${meta.maxSteps.toLocaleString()} search steps without proving the minimum. Exact search is only practical on small or easy graphs.` };
  const k = countColours(best);
  return {
    colors: best,
    colours: k,
    summary: { Colours: k, 'Search steps': steps },
    trace: trace.finish({ line: 7, colors: [...best], nodeLabel: colourLabels(best), vars: { steps }, note: `Minimum: ${k} colour${k === 1 ? '' : 's'}, proved after ${steps.toLocaleString()} search steps.` }),
  };
}
