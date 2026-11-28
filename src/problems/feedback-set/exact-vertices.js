// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { pruneTrees, acyclicWithout, removedLook, label, DIRECTED_ERROR } from './common.js';

export const meta = { id: 'exact-vertices', name: 'Feedback vertices: exact search by size', exact: true, maxCore: 24, maxChecks: 3_000_000 };

export const pseudocode = [
  'core ← the graph after repeatedly removing vertices with at most one edge',
  'for k ← 0, 1, 2, …:',
  '    for each set X of k vertices of the core:',
  '        if the graph without X has no cycle: return X',
];

/**
 * Minimum feedback vertex set by trying sets of size 0, 1, 2, ... The first
 * set that works is a smallest one. Exponential: up to 2^n sets.
 */
export function solve(graph) {
  if (graph.directed) return { error: DIRECTED_ERROR };
  const trace = createTrace(1500);
  const core = [...pruneTrees(graph, graph.nodes.map((_, v) => v))].sort((a, b) => a - b);
  const c = core.length;
  trace.push({ line: 1, nodeClass: Object.fromEntries(graph.nodes.map((_, v) => v).filter((v) => !core.includes(v)).map((v) => [v, 'muted'])), note: `${c} vertices lie on cycles or between them; only those can be needed.` });
  if (c > meta.maxCore) return { error: `${c} vertices left after trimming; trying every set of them is too slow here (limit ${meta.maxCore}).` };
  let checks = 0;
  for (let k = 0; k <= c; k++) {
    const pick = Array.from({ length: k }, (_, i) => i);
    for (;;) {
      if (++checks > meta.maxChecks) return { error: `Stopped after ${meta.maxChecks.toLocaleString()} sets without finding the minimum.` };
      const X = pick.map((i) => core[i]);
      if (acyclicWithout(graph, X)) {
        return {
          removedVertices: X,
          summary: { 'Vertices removed': k, 'Sets checked': checks },
          trace: trace.finish({ line: 4, ...removedLook(graph, X), vars: { 'sets checked': checks }, note: k === 0 ? 'The graph has no cycle: nothing to remove.' : `No smaller set works, but removing ${X.map((v) => label(graph, v)).join(', ')} leaves no cycle: minimum ${k}, after ${checks.toLocaleString()} sets.` }),
        };
      }
      trace.push({ line: 3, ...removedLook(graph, X), vars: { k, 'sets checked': checks }, note: `Without {${X.map((v) => label(graph, v)).join(', ')}} a cycle remains.` });
      // Next k-subset of 0..c-1 in lexicographic order.
      let i = k - 1;
      while (i >= 0 && pick[i] === c - k + i) i--;
      if (i < 0) break;
      pick[i]++;
      for (let j = i + 1; j < k; j++) pick[j] = pick[j - 1] + 1;
    }
  }
  return { error: 'no feedback vertex set found' }; // unreachable: removing the whole core always works
}
