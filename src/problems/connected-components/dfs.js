// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { bothWays, label, compLabels, describe } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'dfs', name: 'Depth-first search' };

export const pseudocode = [
  'count ← 0; every vertex starts unmarked',
  'for each vertex s:',
  '    if s is unmarked: count ← count + 1; push s onto an empty stack',
  '    while the stack is not empty:',
  '        v ← pop the stack',
  '        if v is unmarked:',
  '            mark v; comp[v] ← count',
  '            for each neighbour w of v: if w is unmarked, push w',
  'return comp and count',
];

/**
 * Whatever-first search with a stack as the bag, started from every vertex
 * that is still unmarked. Each start finds one component. Edges are followed
 * in both directions, so on a directed graph this finds weak components.
 * O(V + E).
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = bothWays(graph);
  const comp = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const trace = createTrace(1500);
  let count = 0;
  let examined = 0;
  let largest = 0;
  const marked = [];
  const snap = (extra) => ({
    colors: [...comp],
    nodeLabel: compLabels(comp),
    settled: [...marked],
    prev: [...prevEdge],
    listTitle: 'Stack (top last)',
    ...extra,
  });
  trace.push(snap({ line: 1, list: [], note: n ? 'Every vertex starts unmarked.' : 'The graph has no vertices.' }));

  for (let s = 0; s < n; s++) {
    if (comp[s] >= 0) continue;
    count++;
    const stack = [{ v: s, via: -1 }];
    largest = Math.max(largest, 1);
    trace.push(snap({ line: 3, current: s, list: [label(graph, s)], note: `${label(graph, s)} is unmarked, so it starts component ${count}.` }));
    while (stack.length) {
      const { v, via } = stack.pop();
      if (comp[v] >= 0) {
        trace.push(snap({ line: 5, current: v, frontier: stack.map((x) => x.v), list: stack.map((x) => label(graph, x.v)), note: `Pop ${label(graph, v)}: already marked, skip it.` }));
        continue;
      }
      comp[v] = count - 1;
      prevEdge[v] = via;
      marked.push(v);
      for (const a of adj[v]) {
        examined++;
        if (comp[a.v] < 0) stack.push({ v: a.v, via: a.id });
      }
      largest = Math.max(largest, stack.length);
      trace.push(
        snap({
          line: 8,
          current: v,
          edge: via >= 0 ? via : undefined,
          frontier: stack.map((x) => x.v),
          list: stack.map((x) => label(graph, x.v)),
          note: `Mark ${label(graph, v)} as part of component ${count}, and push its unmarked neighbours.`,
        }),
      );
    }
  }

  return {
    comp,
    count,
    kind: 'weak',
    summary: { Components: count, 'Edges examined': examined, 'Largest stack or queue': largest },
    trace: trace.finish(snap({ line: 9, list: undefined, note: `${count} component${count === 1 ? '' : 's'}: ${describe(graph, comp) || 'none'}.` })),
  };
}
