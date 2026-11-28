// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { unionFind, label, DIRECTED_ERROR } from './common.js';

export const meta = { id: 'spanning-forest', name: 'Feedback edges: complement of a spanning forest', exact: true };

export const pseudocode = [
  'every vertex starts in its own piece',
  'for each edge uv:',
  '    if u and v are already in the same piece: uv closes a cycle; remove it',
  '    else: keep uv and join the two pieces',
  'return the removed edges  // there are E − V + (number of pieces) of them',
];

/** Minimum feedback edge set of an undirected graph. O(E α(V)). */
export function solve(graph) {
  if (graph.directed) return { error: DIRECTED_ERROR };
  const n = graph.nodes.length;
  const uf = unionFind(n);
  const trace = createTrace(1500);
  const kept = [];
  const removed = [];
  const look = () => ({ edgeClass: Object.fromEntries([...kept.map((i) => [i, 'good']), ...removed.map((i) => [i, 'bad'])]) });
  trace.push({ line: 1, note: 'Each vertex is its own piece.' });
  graph.edges.forEach((e, i) => {
    if (uf.union(e.u, e.v)) {
      kept.push(i);
      trace.push({ line: 4, edge: i, ...look(), vars: { removed: removed.length }, note: `Keep ${label(graph, e.u)}–${label(graph, e.v)}: it joins two pieces.` });
    } else {
      removed.push(i);
      trace.push({ line: 3, ...look(), vars: { removed: removed.length }, note: `${label(graph, e.u)} and ${label(graph, e.v)} are already connected, so ${label(graph, e.u)}–${label(graph, e.v)} closes a cycle: remove it.` });
    }
  });
  const pieces = n - kept.length;
  return {
    removedEdges: removed,
    summary: { 'Edges removed': removed.length },
    trace: trace.finish({ line: 5, ...look(), vars: { E: graph.edges.length, V: n, pieces }, note: `Removed ${removed.length} edge${removed.length === 1 ? '' : 's'} = ${graph.edges.length} − ${n} + ${pieces}. What is left is a spanning forest.` }),
  };
}
