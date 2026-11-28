// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, edgeClasses, edgeName, label, treeWeight } from './common.js';
import { MinHeap } from '../../lib/heap.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'prim',
  name: "Prim's (Jarník's) algorithm",
  weights: 'any, including negative',
};

export const pseudocode = [
  'start a tree at one vertex; put its edges in a priority queue',
  'while the queue is not empty:',
  '    take the lightest edge u–v out of the queue',
  '    if both ends are already in the tree: skip it',
  '    add v and the edge u–v to the tree',
  '    put the edges from v to vertices outside the tree in the queue',
  '    if the queue is empty and some vertex is not in the tree: start again from it',
  'return the tree',
];

/** Grow one tree from vertex 0, always adding the lightest edge leaving it. Lazy heap of edges, O(E log V). */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const inTree = new Uint8Array(n);
  const order = [];
  const tree = [];
  const trace = createTrace(1500);
  const heap = new MinHeap();
  let pushes = 0;
  let pops = 0;
  let starts = 0;

  // Ties broken by edge index, so the result is the same on every run.
  const key = (id) => graph.edges[id].w + id / (graph.edges.length + 1) / 1e6;
  const frontier = () => [...new Set(heap.items.map((x) => x.value.to).filter((v) => !inTree[v]))];
  const queued = () => heap.items.filter((x) => !inTree[x.value.to]).sort((a, b) => a.key - b.key).map((x) => `${edgeName(graph, x.value.id)} (${graph.edges[x.value.id].w})`);
  const addVertex = (v) => {
    inTree[v] = 1;
    order.push(v);
    for (const a of adj[v]) {
      if (inTree[a.v]) continue;
      heap.push(key(a.id), { id: a.id, to: a.v });
      pushes++;
    }
  };
  const snap = (extra) => ({ settled: [...order], frontier: frontier(), edgeClass: edgeClasses(tree), list: queued(), listTitle: 'Queue', ...extra });

  for (let root = 0; root < n; root++) {
    if (inTree[root]) continue;
    starts++;
    addVertex(root);
    trace.push(snap({ line: starts === 1 ? 1 : 7, current: root, note: starts === 1 ? `Start the tree at ${label(graph, root)} and queue its ${adj[root].length} edges.` : `Nothing in the queue reaches the rest of the graph. Start a new tree at ${label(graph, root)}.` }));
    while (heap.size) {
      const { value } = heap.pop();
      pops++;
      const { id, to } = value;
      if (inTree[to]) {
        trace.push(snap({ line: 4, edge: id, note: `${edgeName(graph, id)} joins two tree vertices now. Skip it.` }));
        continue;
      }
      tree.push(id);
      addVertex(to);
      trace.push(snap({ line: 5, current: to, edge: id, note: `Lightest edge out of the tree: ${edgeName(graph, id)} (${graph.edges[id].w}). Add ${label(graph, to)}.` }));
    }
  }

  const weight = treeWeight(graph, tree);
  return {
    tree,
    weight,
    trace: trace.finish({ line: 8, settled: [...order], order: [...order], edgeClass: edgeClasses(tree), note: `Done: ${tree.length} edges, total weight ${weight}${starts > 1 ? `, in ${starts} separate trees` : ''}.` }),
    summary: { 'Total weight': weight, 'Tree edges': tree.length, 'Edges examined': pops, 'Heap pushes': pushes, Starts: starts },
  };
}
