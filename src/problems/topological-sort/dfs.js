// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { outArcs, label, names, UNDIRECTED } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'dfs', name: 'Depth-first search (reverse finishing order)' };

export const pseudocode = [
  'every vertex starts new; order ← empty list',
  'for each vertex s that is still new: visit(s)',
  'visit(v): mark v active (it is on the current search path)',
  '    for each edge v → w:',
  '        if w is active: stop; the path from w down to v, plus this edge, is a cycle',
  '        if w is new: visit(w)',
  '    mark v finished; put v at the front of the order',
  'return the order (vertices by finishing time, latest first)',
];

/**
 * Depth-first search from every new vertex. A vertex finishes only after
 * everything it points to has finished, so listing vertices from the last
 * to finish to the first puts every edge forwards. An edge to an active
 * vertex closes a cycle. O(V + E).
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  if (!graph.directed) return { error: UNDIRECTED, trace: trace.finish({ line: 1, note: UNDIRECTED }) };
  const adj = outArcs(graph);
  const NEW = 0;
  const ACTIVE = 1;
  const DONE = 2;
  const status = new Array(n).fill(NEW);
  const finished = [];
  const treeEdge = new Array(n).fill(-1);
  let examined = 0;
  let largest = 0;

  const snap = (path, extra) => {
    const nodeLabel = {};
    finished.forEach((v, i) => (nodeLabel[v] = `done #${i + 1}`));
    return {
      nodeLabel,
      settled: [...finished],
      frontier: path.map((f) => f.v),
      prev: [...treeEdge],
      list: [...finished].reverse().map((v) => label(graph, v)),
      listTitle: 'Order so far (front first)',
      ...extra,
    };
  };
  trace.push(snap([], { line: 1, note: n ? 'Every vertex starts new.' : 'The graph has no vertices.' }));

  for (let s = 0; s < n; s++) {
    if (status[s] !== NEW) continue;
    const path = [{ v: s, i: 0 }];
    status[s] = ACTIVE;
    largest = Math.max(largest, 1);
    trace.push(snap(path, { line: 2, current: s, note: `${label(graph, s)} is new: start a search there.` }));
    while (path.length) {
      const top = path[path.length - 1];
      const v = top.v;
      if (top.i < adj[v].length) {
        const a = adj[v][top.i++];
        examined++;
        const w = a.v;
        if (status[w] === ACTIVE) {
          const from = path.findIndex((f) => f.v === w);
          const cycle = path.slice(from).map((f) => f.v);
          const order = null;
          return {
            order,
            cycle,
            summary: { Order: `none: cycle of ${cycle.length}`, 'Edges examined': examined, 'Largest queue or stack': largest },
            trace: trace.finish(snap(path, { line: 5, current: v, edge: a.id, cycle, note: `${label(graph, w)} is still active, so ${label(graph, v)} → ${label(graph, w)} closes a cycle: ${names(graph, cycle)}, back to ${label(graph, w)}. No topological order exists.` })),
          };
        }
        if (status[w] === NEW) {
          status[w] = ACTIVE;
          treeEdge[w] = a.id;
          path.push({ v: w, i: 0 });
          largest = Math.max(largest, path.length);
          trace.push(snap(path, { line: 6, current: w, edge: a.id, note: `Go from ${label(graph, v)} to new vertex ${label(graph, w)}.` }));
        } else {
          trace.push(snap(path, { line: 4, current: v, edge: a.id, note: `${label(graph, w)} is already finished; nothing to do.` }));
        }
        continue;
      }
      path.pop();
      status[v] = DONE;
      finished.push(v);
      trace.push(snap(path, { line: 7, current: v, note: `Everything after ${label(graph, v)} is finished, so ${label(graph, v)} finishes (#${finished.length}) and goes to the front.` }));
    }
  }

  const order = [...finished].reverse();
  return {
    order,
    summary: { Order: names(graph, order), 'Edges examined': examined, 'Largest queue or stack': largest },
    trace: trace.finish(snap([], { line: 8, order, note: n ? `Order: ${names(graph, order)}.` : 'Nothing to order.' })),
  };
}
