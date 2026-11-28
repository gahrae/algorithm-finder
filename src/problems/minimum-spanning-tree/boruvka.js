// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { UnionFind, componentColours, edgeClasses, edgeName, lighter, treeWeight } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'boruvka',
  name: "Borůvka's algorithm",
  weights: 'any, including negative (ties broken by edge number)',
};

export const pseudocode = [
  'every vertex starts as a tree of its own',
  'repeat while some edge joins two different trees:',
  '    for each tree, find its lightest edge leaving the tree',
  '        (scan every edge once; ties go to the lower edge number)',
  '    add all of those edges at once, merging trees',
  'return the forest',
];

/** Each round, every tree adds its lightest outgoing edge. At most about log₂ V rounds of O(E): O(E log V). */
export function solve(graph) {
  const n = graph.nodes.length;
  const uf = new UnionFind(n);
  const tree = [];
  const trace = createTrace(1500);
  let rounds = 0;
  let examined = 0;

  trace.push({ line: 1, colors: componentColours(uf, n), note: `${n} trees of one vertex each.` });
  for (;;) {
    if (uf.count <= 1) break;
    const cheapest = new Map(); // root -> edge id
    graph.edges.forEach((e, id) => {
      if (e.u === e.v) return;
      examined++;
      const a = uf.find(e.u);
      const b = uf.find(e.v);
      if (a === b) return;
      for (const r of [a, b]) if (!cheapest.has(r) || lighter(graph, id, cheapest.get(r))) cheapest.set(r, id);
    });
    if (!cheapest.size) break;
    rounds++;
    const safe = [...new Set(cheapest.values())];
    const hot = edgeClasses(tree);
    for (const id of safe) hot[id] = 'hot';
    trace.push({
      line: 3,
      colors: componentColours(uf, n),
      edgeClass: hot,
      list: safe.map((id) => `${edgeName(graph, id)} (${graph.edges[id].w})`),
      listTitle: 'Lightest edge out of each tree',
      vars: { round: rounds },
      note: `Round ${rounds}: ${uf.count} trees. Each one picks its lightest outgoing edge (orange): ${safe.length} different edges.`,
    });
    for (const id of safe) if (uf.union(graph.edges[id].u, graph.edges[id].v)) tree.push(id);
    trace.push({ line: 5, colors: componentColours(uf, n), edgeClass: edgeClasses(tree), vars: { round: rounds }, note: `Add them all. ${uf.count} tree${uf.count === 1 ? '' : 's'} left.` });
  }

  const weight = treeWeight(graph, tree);
  return {
    tree,
    weight,
    trace: trace.finish({ line: 6, colors: componentColours(uf, n), edgeClass: edgeClasses(tree), note: `Done after ${rounds} round${rounds === 1 ? '' : 's'}: ${tree.length} edges, total weight ${weight}.` }),
    summary: { 'Total weight': weight, 'Tree edges': tree.length, 'Edges examined': examined, Rounds: rounds },
  };
}
