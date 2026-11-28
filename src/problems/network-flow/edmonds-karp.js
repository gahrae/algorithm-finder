// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { residual, room, push, flowLabels, flowClasses, finalStep, pathText, refusal, label } from './flow.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'edmonds-karp', name: 'Edmonds–Karp (shortest paths)' };

export const pseudocode = [
  'start with zero flow on every edge',
  'repeat:',
  '    search breadth-first from s for a path to t with the fewest arcs, using only arcs with room left',
  '    if there is no such path: stop',
  '    b ← the smallest room on the path (the bottleneck)',
  '    push b more units along the path (taking flow back on backward arcs)',
  'return the flow; the vertices still reachable from s give a minimum cut',
];

/** Breadth-first search for a shortest augmenting path. */
function bfsPath(R, s, t, count) {
  const via = new Array(R.n).fill(null);
  const dist = new Array(R.n).fill(Infinity);
  dist[s] = 0;
  const queue = [s];
  for (let head = 0; head < queue.length && dist[t] === Infinity; head++) {
    const u = queue[head];
    for (const a of R.adj[u]) {
      count.arcs++;
      if (room(a) > 0 && dist[a.to] === Infinity) {
        dist[a.to] = dist[u] + 1;
        via[a.to] = a;
        queue.push(a.to);
      }
    }
  }
  if (dist[t] === Infinity) return { path: null, dist };
  const path = [];
  for (let v = t; v !== s; v = via[v].from) path.push(via[v]);
  return { path: path.reverse(), dist };
}

export function solve(graph, s, t) {
  const bad = refusal(graph);
  if (bad) return { error: bad };
  const R = residual(graph);
  const trace = createTrace(1500);
  const count = { arcs: 0 };
  let value = 0;
  let paths = 0;
  trace.push({ line: 1, edgeLabel: flowLabels(graph, R), note: 'All flows start at 0. Labels show flow/capacity.' });
  for (;;) {
    const { path, dist } = bfsPath(R, s, t, count);
    const levels = Object.fromEntries(dist.map((d, v) => [v, d === Infinity ? '' : `level ${d}`]));
    if (!path) {
      trace.push({ line: 4, nodeLabel: levels, edgeLabel: flowLabels(graph, R), edgeClass: flowClasses(graph, R), note: `No path from ${label(graph, s)} to ${label(graph, t)} has room left, so the flow is maximum.` });
      break;
    }
    const b = Math.min(...path.map(room));
    const edges = path.map((a) => a.edge);
    trace.push({ line: 5, pathEdges: edges, nodeLabel: levels, edgeLabel: flowLabels(graph, R), vars: { path: paths + 1, arcs: path.length, bottleneck: b }, note: `Breadth-first search found ${pathText(graph, s, path)} (${path.length} arcs, the fewest possible); its bottleneck is ${b}.` });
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
