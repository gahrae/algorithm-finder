// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { neighbours, label, edgeText } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'dfs-lowlink', name: 'Depth-first search with low links (Hopcroft–Tarjan)' };

export const pseudocode = [
  'for each vertex not yet visited: start a depth-first search there (a root)',
  'on entering v: tin[v] ← next time; low[v] ← tin[v]',
  'for each edge v–w other than the tree edge we came in by:',
  '    if w was visited: low[v] ← min(low[v], tin[w])            (a back edge)',
  '    else: visit w as a child of v; low[v] ← min(low[v], low[w])',
  '        if low[w] > tin[v]: the edge v–w is a bridge',
  '        if v is not a root and low[w] ≥ tin[v]: v is a cut vertex',
  'a root is a cut vertex if it has more than one child',
];

/**
 * Hopcroft and Tarjan's linear-time method. low[v] is the earliest entry time
 * reachable from v's subtree using one back edge. Iterative, so deep graphs
 * cannot overflow the call stack.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = neighbours(graph);
  const tin = new Array(n).fill(-1);
  const low = new Array(n).fill(-1);
  const parentEdge = new Array(n).fill(-1);
  const isCut = new Uint8Array(n);
  const bridges = [];
  const treeEdges = [];
  const trace = createTrace(1500);
  let timer = 0;
  let examined = 0;

  const labels = () => Object.fromEntries(tin.map((t, v) => [v, t < 0 ? '' : `${t} / ${low[v]}`]));
  const snapshot = (extra) => ({
    nodeLabel: labels(),
    nodeClass: Object.fromEntries([...isCut.keys()].filter((v) => isCut[v]).map((v) => [v, 'bad'])),
    edgeClass: Object.fromEntries([...treeEdges.map((i) => [i, 'accent']), ...bridges.map((i) => [i, 'bad'])]),
    ...extra,
  });

  trace.push({ line: 1, note: 'Labels under vertices will read entry time / low link.' });
  for (let root = 0; root < n; root++) {
    if (tin[root] >= 0) continue;
    let rootChildren = 0;
    tin[root] = low[root] = timer++;
    trace.push(snapshot({ line: 2, current: root, note: `Start a search at ${label(graph, root)}.` }));
    const stack = [{ v: root, i: 0 }];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const v = top.v;
      if (top.i < adj[v].length) {
        const { to: w, edge } = adj[v][top.i++];
        examined++;
        if (edge === parentEdge[v]) continue; // skip only the edge we came in by, so parallel edges count
        if (tin[w] >= 0) {
          if (tin[w] < low[v]) {
            low[v] = tin[w];
            trace.push(snapshot({ line: 4, current: v, edge, note: `Back edge ${edgeText(graph, edge)}: low[${label(graph, v)}] drops to ${low[v]}.` }));
          }
        } else {
          parentEdge[w] = edge;
          treeEdges.push(edge);
          if (v === root) rootChildren++;
          tin[w] = low[w] = timer++;
          stack.push({ v: w, i: 0 });
          trace.push(snapshot({ line: 5, current: w, note: `Go down ${edgeText(graph, edge)} to ${label(graph, w)} (entry time ${tin[w]}).` }));
        }
        continue;
      }
      // v is finished: report to its parent.
      stack.pop();
      if (!stack.length) break;
      const p = stack[stack.length - 1].v;
      low[p] = Math.min(low[p], low[v]);
      const edge = parentEdge[v];
      if (low[v] > tin[p]) {
        bridges.push(edge);
        trace.push(snapshot({ line: 6, current: p, note: `Nothing below ${label(graph, v)} reaches above it, so ${edgeText(graph, edge)} is a bridge.` }));
      }
      if (p !== root && low[v] >= tin[p] && !isCut[p]) {
        isCut[p] = 1;
        trace.push(snapshot({ line: 7, current: p, note: `Nothing below ${label(graph, v)} reaches above ${label(graph, p)}, so ${label(graph, p)} is a cut vertex.` }));
      }
    }
    if (rootChildren > 1) {
      isCut[root] = 1;
      trace.push(snapshot({ line: 8, current: root, note: `Root ${label(graph, root)} has ${rootChildren} children in the search tree, so it is a cut vertex.` }));
    }
  }
  const cutVertices = [...isCut.keys()].filter((v) => isCut[v]);
  bridges.sort((a, b) => a - b);
  const names = cutVertices.map((v) => label(graph, v)).join(', ') || 'none';
  return {
    cutVertices,
    bridges,
    summary: { 'Cut vertices': cutVertices.length, Bridges: bridges.length, 'Edges examined': examined },
    trace: trace.finish(snapshot({ line: 8, note: `Done. Cut vertices (red): ${names}. Bridges (red edges): ${bridges.map((i) => edgeText(graph, i)).join(', ') || 'none'}.` })),
  };
}
