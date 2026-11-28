// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { outArcs, reversedArcs, label, compLabels, describe } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'kosaraju', name: 'Kosaraju–Sharir (strong components)' };

export const pseudocode = [
  'phase 1: depth-first search of the reversed graph, from every vertex not yet visited',
  '    when a vertex finishes (all its edges done), push it onto stack S',
  'phase 2: count ← 0; every vertex starts unlabelled',
  'while S is not empty:',
  '    v ← pop S',
  '    if v is unlabelled: count ← count + 1',
  '        give label count to every unlabelled vertex that v can reach in the original graph',
  'return comp and count',
];

/**
 * Two depth-first passes. The last vertex to finish in the reversed graph
 * lies in a sink component of the original graph, so searching from it
 * there finds exactly that component. O(V + E).
 * On an undirected graph every edge works both ways, and the strong
 * components are the ordinary components.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const fwd = outArcs(graph);
  const rev = reversedArcs(graph);
  const trace = createTrace(1500);
  const visited = new Uint8Array(n);
  const finished = [];
  const S = [];
  const comp = new Array(n).fill(-1);
  let examined = 0;
  const finishLabels = () => {
    const out = {};
    finished.forEach((v, i) => (out[v] = `done #${i + 1}`));
    return out;
  };

  trace.push({ line: 1, note: n ? 'Phase 1 searches the graph with every edge reversed.' : 'The graph has no vertices.' });
  // Phase 1: iterative DFS on the reversed graph, recording finishing order.
  for (let r = 0; r < n; r++) {
    if (visited[r]) continue;
    const stack = [{ v: r, i: 0 }];
    visited[r] = 1;
    trace.push({ line: 1, current: r, settled: [...finished], frontier: stack.map((f) => f.v), nodeLabel: finishLabels(), list: S.map((v) => label(graph, v)), listTitle: 'S', note: `Start a reversed search at ${label(graph, r)}.` });
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i < rev[top.v].length) {
        const a = rev[top.v][top.i++];
        examined++;
        if (!visited[a.v]) {
          visited[a.v] = 1;
          stack.push({ v: a.v, i: 0 });
          trace.push({ line: 1, current: a.v, edge: a.id, settled: [...finished], frontier: stack.map((f) => f.v), nodeLabel: finishLabels(), list: S.map((v) => label(graph, v)), listTitle: 'S', note: `Follow an edge backwards from ${label(graph, top.v)} to ${label(graph, a.v)}.` });
        }
      } else {
        stack.pop();
        finished.push(top.v);
        S.push(top.v);
        trace.push({ line: 2, current: top.v, settled: [...finished], frontier: stack.map((f) => f.v), nodeLabel: finishLabels(), list: S.map((v) => label(graph, v)), listTitle: 'S', note: `${label(graph, top.v)} is finished: push it onto S.` });
      }
    }
  }

  // Phase 2: pop S; each unlabelled vertex starts a new component.
  let count = 0;
  const snap2 = (extra) => ({ colors: [...comp], nodeLabel: compLabels(comp), list: S.map((v) => label(graph, v)), listTitle: 'S', ...extra });
  trace.push(snap2({ line: 3, note: 'Phase 2 pops S and searches the original graph.' }));
  while (S.length) {
    const v = S.pop();
    if (comp[v] >= 0) {
      trace.push(snap2({ line: 5, current: v, note: `Pop ${label(graph, v)}: already labelled.` }));
      continue;
    }
    count++;
    trace.push(snap2({ line: 6, current: v, note: `Pop ${label(graph, v)}: unlabelled, so it starts strong component ${count}.` }));
    const bag = [v];
    comp[v] = count - 1;
    while (bag.length) {
      const x = bag.pop();
      for (const a of fwd[x]) {
        examined++;
        if (comp[a.v] < 0) {
          comp[a.v] = count - 1;
          bag.push(a.v);
          trace.push(snap2({ line: 7, current: a.v, edge: a.id, note: `${label(graph, x)} reaches ${label(graph, a.v)}: label it ${count}.` }));
        }
      }
    }
  }

  return {
    comp,
    count,
    kind: 'strong',
    summary: { Components: count, 'Edges examined': examined },
    trace: trace.finish(snap2({ line: 8, list: undefined, note: `${count} strong component${count === 1 ? '' : 's'}: ${describe(graph, comp) || 'none'}.` })),
  };
}
