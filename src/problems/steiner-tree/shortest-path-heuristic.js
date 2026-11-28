// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { adjacency, dijkstra, pathEdges, terminalsOf, label, answer, disconnected, negativeError, weightOf, verticesOf } from './common.js';

export const meta = { id: 'shortest-path-heuristic', name: 'Grow from a terminal (Takahashi–Matsuyama)' };

export const pseudocode = [
  'tree ← the first terminal',
  'while some terminal is not in the tree:',
  '    find shortest paths from the whole tree to every vertex',
  '    t ← the terminal closest to the tree',
  '    add the shortest path from the tree to t',
  'return the tree',
];

/** Prim-like growth by shortest paths. A 2 − 2/t approximation. O(t · E log V). */
export function solve(graph) {
  const bad = negativeError(graph);
  if (bad) return { error: bad };
  const adj = adjacency(graph);
  const terms = terminalsOf(graph);
  const trace = createTrace(1500);
  const cut = disconnected(graph, adj, terms);
  if (cut) return { error: cut };
  if (terms.length < 2) {
    trace.push({ line: 1, note: terms.length ? 'Only one terminal: nothing to connect.' : 'No terminals marked. Double-click vertices to mark them.' });
    return answer(graph, [], trace, 6, 'The empty tree.');
  }
  const ids = [];
  const inTree = new Set([terms[0]]);
  trace.push({ line: 1, current: terms[0], note: `Start the tree at terminal ${label(graph, terms[0])}.` });
  let searches = 0;
  for (;;) {
    const left = terms.filter((t) => !inTree.has(t));
    if (!left.length) break;
    const { dist, via } = dijkstra(graph, adj, [...inTree]);
    searches++;
    const t = left.reduce((a, b) => (dist[b] < dist[a] ? b : a));
    const path = pathEdges(graph, via, t);
    ids.push(...path);
    for (const v of verticesOf(graph, path)) inTree.add(v);
    trace.push({
      line: 5,
      current: t,
      dist,
      edgeClass: Object.fromEntries(ids.map((id) => [id, path.includes(id) ? 'hot' : 'good'])),
      vars: { weight: weightOf(graph, ids) },
      note: `Closest terminal to the tree: ${label(graph, t)}, at distance ${dist[t]}. Add its path.`,
    });
  }
  return answer(graph, ids, trace, 6, `Tree of weight ${weightOf(graph, ids)}.`, { 'Shortest-path searches': searches });
}
