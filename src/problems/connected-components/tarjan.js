// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { outArcs, label, describe } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'tarjan', name: "Tarjan's strong components" };

export const pseudocode = [
  'counter ← 0; S ← empty stack; every vertex starts unvisited',
  'for each unvisited vertex v: visit(v)',
  'visit(v): index[v] ← low[v] ← counter; counter ← counter + 1; push v onto S',
  '    for each edge v → w:',
  '        if w is unvisited: visit(w); low[v] ← min(low[v], low[w])',
  '        else if w is on S: low[v] ← min(low[v], index[w])',
  '    if low[v] = index[v]: pop S down to v; the popped vertices are one strong component',
  'return comp and count',
];

/**
 * One depth-first search. low[v] is the smallest index v's subtree can reach
 * among vertices still on S. A vertex whose low equals its own index is the
 * first one visited in its component, and that component sits on top of S.
 * O(V + E).
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = outArcs(graph);
  const trace = createTrace(1500);
  const index = new Array(n).fill(-1);
  const low = new Array(n).fill(-1);
  const onStack = new Uint8Array(n);
  const S = [];
  const comp = new Array(n).fill(-1);
  let counter = 0;
  let count = 0;
  let examined = 0;

  const snap = (extra) => {
    const nodeLabel = {};
    for (let v = 0; v < n; v++) if (index[v] >= 0) nodeLabel[v] = comp[v] >= 0 ? `C${comp[v] + 1}` : `${index[v]}/${low[v]}`;
    return { colors: [...comp], nodeLabel, frontier: S.filter((v) => comp[v] < 0), list: S.map((v) => label(graph, v)), listTitle: 'S', ...extra };
  };
  trace.push(snap({ line: 1, note: n ? 'Under each vertex: index/low once visited, or its component once found.' : 'The graph has no vertices.' }));

  for (let r = 0; r < n; r++) {
    if (index[r] >= 0) continue;
    const stack = [];
    const enter = (v) => {
      index[v] = low[v] = counter++;
      S.push(v);
      onStack[v] = 1;
      stack.push({ v, i: 0 });
    };
    enter(r);
    trace.push(snap({ line: 3, current: r, note: `Visit ${label(graph, r)}: index ${index[r]}.` }));
    while (stack.length) {
      const top = stack[stack.length - 1];
      const v = top.v;
      if (top.i < adj[v].length) {
        const a = adj[v][top.i++];
        examined++;
        const w = a.v;
        if (index[w] < 0) {
          enter(w);
          trace.push(snap({ line: 5, current: w, edge: a.id, note: `Visit ${label(graph, w)} from ${label(graph, v)}: index ${index[w]}.` }));
        } else if (onStack[w]) {
          if (index[w] < low[v]) low[v] = index[w];
          trace.push(snap({ line: 6, current: v, edge: a.id, note: `${label(graph, w)} is still on S, so ${label(graph, v)} can reach back to index ${index[w]}: low is ${low[v]}.` }));
        }
        continue;
      }
      // v is finished.
      stack.pop();
      if (stack.length) {
        const p = stack[stack.length - 1].v;
        if (low[v] < low[p]) low[p] = low[v];
      }
      if (low[v] === index[v]) {
        const members = [];
        let x;
        do {
          x = S.pop();
          onStack[x] = 0;
          comp[x] = count;
          members.push(x);
        } while (x !== v);
        count++;
        trace.push(snap({ line: 7, current: v, note: `low = index at ${label(graph, v)}: pop {${members.map((m) => label(graph, m)).join(', ')}} as strong component ${count}.` }));
      } else {
        trace.push(snap({ line: 5, current: v, note: `${label(graph, v)} is finished with low ${low[v]} < index ${index[v]}: it stays on S.` }));
      }
    }
  }

  return {
    comp,
    count,
    kind: 'strong',
    summary: { Components: count, 'Edges examined': examined },
    trace: trace.finish(snap({ line: 8, list: undefined, note: `${count} strong component${count === 1 ? '' : 's'}: ${describe(graph, comp) || 'none'}.` })),
  };
}
