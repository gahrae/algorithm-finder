// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { residual, room, push, flowLabels, flowClasses, finalStep, pathText, refusal, label } from './flow.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'ford-fulkerson', name: 'Ford–Fulkerson (depth-first paths)' };

export const pseudocode = [
  'start with zero flow on every edge',
  'repeat:',
  '    search depth-first from s for a path to t using only arcs with room left',
  '    if there is no such path: stop',
  '    b ← the smallest room on the path (the bottleneck)',
  '    push b more units along the path (taking flow back on backward arcs)',
  'return the flow; the vertices still reachable from s give a minimum cut',
];

/** Depth-first search for any augmenting path. Returns the arcs, or null. */
function dfsPath(R, s, t, count) {
  const seen = new Uint8Array(R.n);
  const via = new Array(R.n).fill(null);
  const next = new Array(R.n).fill(0); // which arc of u to try next
  const stack = [s];
  seen[s] = 1;
  while (stack.length) {
    const u = stack[stack.length - 1];
    if (u === t) break;
    if (next[u] >= R.adj[u].length) {
      stack.pop();
      continue;
    }
    const a = R.adj[u][next[u]++];
    count.arcs++;
    if (room(a) > 0 && !seen[a.to]) {
      seen[a.to] = 1;
      via[a.to] = a;
      stack.push(a.to);
    }
  }
  if (!seen[t]) return { path: null, seen };
  const path = [];
  for (let v = t; v !== s; v = via[v].from) path.push(via[v]);
  return { path: path.reverse(), seen };
}

export function solve(graph, s, t) {
  const bad = refusal(graph);
  if (bad) return { error: bad };
  const R = residual(graph);
  const trace = createTrace(1500);
  const count = { arcs: 0 };
  let value = 0;
  let paths = 0;
  trace.push({ line: 1, edgeLabel: flowLabels(graph, R), note: `All flows start at 0. Labels show flow/capacity.` });
  for (;;) {
    const { path, seen } = dfsPath(R, s, t, count);
    if (!path) {
      trace.push({ line: 4, settled: [...seen.keys()].filter((v) => seen[v]), edgeLabel: flowLabels(graph, R), edgeClass: flowClasses(graph, R), note: `No path from ${label(graph, s)} to ${label(graph, t)} has room left, so the flow is maximum.` });
      break;
    }
    const b = Math.min(...path.map(room));
    const edges = path.map((a) => a.edge);
    trace.push({ line: 5, pathEdges: edges, edgeLabel: flowLabels(graph, R), vars: { path: paths + 1, bottleneck: b }, note: `Depth-first search found ${pathText(graph, s, path)}; its bottleneck is ${b}.` });
    for (const a of path) push(a, b);
    value += b;
    paths++;
    trace.push({ line: 6, pathEdges: edges, edgeLabel: flowLabels(graph, R), edgeClass: flowClasses(graph, R), vars: { path: paths, flow: value }, note: `Pushed ${b} more. Flow is now ${value}.` });
  }
  const fin = finalStep(graph, R, 7, value);
  return {
    value,
    flows: graph.edges.map((_, i) => R.arcs[2 * i].flow),
    cutSide: fin.side,
    cutEdges: fin.cut,
    summary: { 'Max flow': value, 'Augmenting paths': paths, 'Arcs scanned': count.arcs },
    trace: trace.finish(fin.step),
  };
}
