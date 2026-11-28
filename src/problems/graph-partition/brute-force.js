// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { simpleEdges } from '../vertex-cover/graph-sets.js';
import { sideView, sideLabels } from './partition.js';

export const meta = { id: 'brute-force', name: 'Brute force (every balanced split)', exact: true, maxN: 20 };

export const pseudocode = [
  'best ← ∞',
  'for each S holding the first vertex, with ⌊n/2⌋ or ⌈n/2⌉ vertices:',
  '    c ← number of edges with exactly one end in S',
  '    if c < best: best ← c; keep S',
  'return the kept S and the rest',
];

/**
 * Try every balanced split. Keeping the first vertex in S counts each split
 * once. C(n−1, ⌊n/2⌋−1) splits for even n.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  if (n > meta.maxN) return { error: `Brute force is limited to ${meta.maxN} vertices (${n} given).` };
  const trace = createTrace(1500);
  const edges = simpleEdges(graph);
  if (n < 2) {
    const side = new Array(n).fill(0);
    return { side, cut: 0, summary: { 'Edges cut': 0, 'Splits tried': n }, stats: { splits: n }, trace: trace.finish({ line: 5, ...sideView(graph, side), note: n ? 'One vertex: nothing to split.' : 'The graph is empty.' }) };
  }
  const sizes = new Set([Math.floor(n / 2), Math.ceil(n / 2)]);
  const side = new Array(n).fill(1);
  side[0] = 0;
  let best = Infinity;
  let bestSide = null;
  let splits = 0;
  trace.push({ line: 1, ...sideView(graph, side), note: `Fix ${graph.nodes[0].label} on the first side; every split is tried once.` });
  // Choose the rest of S from vertices 1..n−1 by recursion.
  function choose(v, inS) {
    if (v === n) {
      if (!sizes.has(inS)) return;
      splits++;
      let c = 0;
      for (const e of edges) if (side[e.u] !== side[e.v]) c++;
      if (c < best) {
        best = c;
        bestSide = [...side];
        trace.push({ line: 4, ...sideView(graph, side), vars: { tried: splits, best }, note: `New best: ${c} edge${c === 1 ? '' : 's'} cut.` });
      }
      return;
    }
    const maxS = Math.max(...sizes);
    if (inS < maxS) {
      side[v] = 0;
      choose(v + 1, inS + 1);
      side[v] = 1;
    }
    if (inS + (n - v - 1) >= Math.min(...sizes)) choose(v + 1, inS);
  }
  choose(1, 1);
  return {
    side: bestSide,
    cut: best,
    summary: { 'Edges cut': best, 'Splits tried': splits },
    stats: { splits },
    trace: trace.finish({ line: 5, ...sideView(graph, bestSide), vars: { tried: splits, best }, note: `Checked all ${splits} balanced splits. Fewest edges cut: ${best}. One side: ${sideLabels(graph, bestSide, 0)}.` }),
  };
}
