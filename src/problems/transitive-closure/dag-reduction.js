// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency } from '../shortest-path/graph.js';
import { createTrace } from '../../lib/trace.js';
import { label, emptyReach, copyReach, countPairs, reachTable, topologicalOrder } from './common.js';

export const meta = { id: 'dag-reduction', name: 'Closure and reduction of a DAG' };

export const pseudocode = [
  'if the graph has a directed cycle: stop (the reduction is not unique)',
  'order ← a topological order of the vertices',
  'for each vertex u, from last in the order to first:',
  '    reach[u] ← the union of {v} and reach[v] over all edges u → v',
  'for each edge u → v:',
  '    if another edge u → w has reach[w][v]: drop u → v (a longer path exists)',
  '    otherwise keep u → v',
  'return reach and the kept edges',
];

/**
 * For a directed acyclic graph. Rows of the closure are built from the
 * sinks backwards, so every row is final before it is used. An edge u → v is
 * redundant exactly when u can reach v some other way.
 */
export function solve(graph) {
  if (!graph.directed) return { error: 'Transitive reduction needs a directed graph.' };
  const n = graph.nodes.length;
  const order = topologicalOrder(graph);
  if (!order) return { error: 'The graph has a directed cycle, so this method refuses: with cycles the reduction is not unique and need not use only original edges.' };
  const adj = adjacency(graph);
  const reach = emptyReach(n);
  const trace = createTrace(1500);
  let cells = 0;
  trace.push({ line: 2, order: [...order], table: reachTable(graph, reach), note: `No cycle. Topological order: ${order.map((v) => label(graph, v)).join(', ')}.` });

  const done = [];
  for (let i = n - 1; i >= 0; i--) {
    const u = order[i];
    for (const a of adj[u]) {
      reach[u][a.v] = true;
      for (let x = 0; x < n; x++) {
        cells++;
        if (reach[a.v][x]) reach[u][x] = true;
      }
    }
    done.push(u);
    trace.push({
      line: 4,
      current: u,
      settled: [...done],
      order: [...order],
      table: reachTable(graph, copyReach(reach), Object.fromEntries(reach[u].map((b, x) => [`${u},${x}`, b ? 'good' : null]).filter(([, c]) => c))),
      note: `${label(graph, u)} reaches ${reach[u].filter(Boolean).length} vertices: its out-neighbours and everything they reach.`,
    });
  }

  const kept = [];
  const dropped = [];
  const edgeClass = {};
  const seen = new Set();
  const finalTable = reachTable(graph, reach);
  graph.edges.forEach((e, id) => {
    const key = `${e.u}>${e.v}`;
    let via = -1;
    if (e.u === e.v || seen.has(key)) via = e.u;
    else for (const a of adj[e.u]) if (a.v !== e.v && reach[a.v][e.v]) { via = a.v; break; }
    seen.add(key);
    if (via >= 0) {
      dropped.push(id);
      edgeClass[id] = 'muted';
    } else {
      kept.push(id);
      edgeClass[id] = 'chosen';
    }
    trace.push({
      line: via >= 0 ? 6 : 7,
      edge: id,
      edgeClass: { ...edgeClass },
      table: finalTable,
      note: via >= 0
        ? (via === e.u ? `Drop ${label(graph, e.u)} → ${label(graph, e.v)}: it repeats another edge.` : `Drop ${label(graph, e.u)} → ${label(graph, e.v)}: ${label(graph, e.u)} → ${label(graph, via)} already leads to ${label(graph, e.v)}.`)
        : `Keep ${label(graph, e.u)} → ${label(graph, e.v)}: no other route between them.`,
    });
  });

  const pairs = countPairs(reach);
  return {
    reach,
    kept,
    dropped,
    summary: { 'Reachable pairs': pairs, 'Cell updates': cells, 'Edges kept': kept.length, 'Edges dropped': dropped.length },
    stats: { cells },
    trace: trace.finish({ line: 8, edgeClass, table: reachTable(graph, reach), note: `Kept ${kept.length} of ${graph.edges.length} edges (green); the ${dropped.length} faded ones add no new reachability.` }),
  };
}
