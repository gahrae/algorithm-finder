// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { outArcs, label, names, UNDIRECTED } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'kahn', name: "Kahn's algorithm (remove sources)" };

export const pseudocode = [
  'indeg[v] ← number of edges into v, for every vertex',
  'queue ← every vertex with indeg 0 (nothing has to come before it)',
  'while the queue is not empty:',
  '    u ← take the front of the queue; append u to the order',
  '    for each edge u → v:',
  '        indeg[v] ← indeg[v] − 1; if it is now 0, add v to the queue',
  'if the order has every vertex: return it',
  'otherwise the vertices left over sit on or behind a cycle: no order exists',
];

/**
 * Repeatedly take a vertex with no remaining incoming edges and delete its
 * outgoing edges. O(V + E). Vertices come out in rounds: everything in
 * round k could be done in parallel once rounds before it are finished.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  if (!graph.directed) return { error: UNDIRECTED, trace: trace.finish({ line: 1, note: UNDIRECTED }) };
  const adj = outArcs(graph);
  const indeg = new Array(n).fill(0);
  for (const list of adj) for (const a of list) indeg[a.v]++;
  const round = new Array(n).fill(-1);
  const order = [];
  const removed = {};
  let examined = 0;
  let largest = 0;

  const snap = (queue, extra) => {
    const nodeLabel = {};
    for (let v = 0; v < n; v++) nodeLabel[v] = round[v] >= 0 && order.includes(v) ? `round ${round[v] + 1}` : `in ${indeg[v]}`;
    return { nodeLabel, order: [...order], settled: [...order], frontier: [...queue], edgeClass: { ...removed }, list: queue.map((v) => label(graph, v)), listTitle: 'Queue', ...extra };
  };

  const queue = [];
  for (let v = 0; v < n; v++) if (indeg[v] === 0) (queue.push(v), (round[v] = 0));
  largest = queue.length;
  trace.push(snap(queue, { line: 2, note: n ? `Under each vertex: edges still coming in. ${queue.length ? `Start with ${names(graph, queue)}.` : 'Every vertex has an edge coming in.'}` : 'The graph has no vertices.' }));

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    order.push(u);
    trace.push(snap(queue.slice(head), { line: 4, current: u, note: `${label(graph, u)} has nothing left before it: it is #${order.length} in the order.` }));
    for (const a of adj[u]) {
      examined++;
      indeg[a.v]--;
      removed[a.id] = 'muted';
      if (indeg[a.v] === 0) {
        queue.push(a.v);
        round[a.v] = round[u] + 1;
      }
      largest = Math.max(largest, queue.length - head);
      trace.push(snap(queue.slice(head), { line: 6, current: u, edge: a.id, note: indeg[a.v] === 0 ? `Remove ${label(graph, u)} → ${label(graph, a.v)}: ${label(graph, a.v)} has nothing left before it, so queue it.` : `Remove ${label(graph, u)} → ${label(graph, a.v)}: ${label(graph, a.v)} still waits for ${indeg[a.v]} more.` }));
    }
  }

  const rounds = order.length ? Math.max(...order.map((v) => round[v])) + 1 : 0;
  if (order.length < n) {
    const stuck = [];
    for (let v = 0; v < n; v++) if (indeg[v] > 0) stuck.push(v);
    const nodeClass = Object.fromEntries(stuck.map((v) => [v, 'bad']));
    return {
      order: null,
      stuck,
      summary: { Order: `none: ${stuck.length} vertices stuck`, 'Edges examined': examined, 'Largest queue or stack': largest },
      trace: trace.finish(snap([], { line: 8, nodeClass, note: `The queue is empty but ${stuck.length} vertices still have edges coming in (${names(graph, stuck)}). They sit on or behind a cycle, so there is no topological order.` })),
    };
  }
  return {
    order,
    rounds,
    summary: { Order: names(graph, order), 'Edges examined': examined, 'Largest queue or stack': largest, Rounds: rounds },
    trace: trace.finish(snap([], { line: 7, note: n ? `Order: ${names(graph, order)}, in ${rounds} round${rounds === 1 ? '' : 's'}.` : 'Nothing to order.' })),
  };
}
