// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { UnionFind, componentColours, edgeClasses, edgeName, lighter, treeWeight } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'kruskal',
  name: "Kruskal's algorithm",
  weights: 'any, including negative',
};

export const pseudocode = [
  'sort the edges from lightest to heaviest',
  'put every vertex in a set of its own',
  'for each edge u–v in sorted order:',
  '    if u and v are in different sets:',
  '        add u–v to the tree; merge the two sets',
  '    else: skip it (it would close a cycle)',
  '    stop early once the tree has V − 1 edges',
  'return the tree (a forest if the graph is disconnected)',
];

/** Sort once, then add every edge that joins two different trees. O(E log E). */
export function solve(graph) {
  const n = graph.nodes.length;
  const order = graph.edges.map((_, i) => i).filter((i) => graph.edges[i].u !== graph.edges[i].v);
  order.sort((a, b) => (lighter(graph, a, b) ? -1 : lighter(graph, b, a) ? 1 : 0));
  const uf = new UnionFind(n);
  const tree = [];
  const rejected = [];
  const trace = createTrace(1500);
  let examined = 0;
  const queueList = (from) => order.slice(from).map((id) => `${edgeName(graph, id)} (${graph.edges[id].w})`);

  trace.push({ line: 1, list: queueList(0), listTitle: 'Sorted edges', note: `Sort the ${order.length} edges by weight.` });
  trace.push({ line: 2, colors: componentColours(uf, n), list: queueList(0), listTitle: 'Sorted edges', note: `Every vertex starts as its own tree: ${n} trees.` });

  let i = 0;
  for (; i < order.length; i++) {
    if (n > 0 && tree.length === n - 1) break;
    const id = order[i];
    const { u, v, w } = graph.edges[id];
    examined++;
    const base = { edge: id, colors: componentColours(uf, n), edgeClass: edgeClasses(tree, rejected), list: queueList(i + 1), listTitle: 'Still to look at' };
    trace.push({ ...base, line: 3, note: `Next lightest edge: ${edgeName(graph, id)} (weight ${w}).` });
    if (uf.find(u) !== uf.find(v)) {
      uf.union(u, v);
      tree.push(id);
      trace.push({ ...base, line: 5, colors: componentColours(uf, n), edgeClass: edgeClasses(tree, rejected), note: `Its ends are in different trees, so add it. ${uf.count} tree${uf.count === 1 ? '' : 's'} left.` });
    } else {
      rejected.push(id);
      trace.push({ ...base, line: 6, edgeClass: edgeClasses(tree, rejected), note: `Both ends are already in the same tree, so this edge would close a cycle. Skip it.` });
    }
  }
  if (n > 0 && tree.length === n - 1 && i < order.length) {
    trace.push({ line: 7, colors: componentColours(uf, n), edgeClass: edgeClasses(tree, rejected), list: queueList(i), listTitle: 'Never looked at', note: `The tree has V − 1 = ${n - 1} edges, so the remaining ${order.length - i} edges can be ignored.` });
  }

  const weight = treeWeight(graph, tree);
  return {
    tree,
    weight,
    trace: trace.finish({ line: 8, colors: componentColours(uf, n), edgeClass: edgeClasses(tree, rejected), note: `Done: ${tree.length} edges, total weight ${weight}${uf.count > 1 ? `, a forest of ${uf.count} trees` : ''}.` }),
    summary: { 'Total weight': weight, 'Tree edges': tree.length, 'Edges examined': examined, 'Edges sorted': order.length },
  };
}
