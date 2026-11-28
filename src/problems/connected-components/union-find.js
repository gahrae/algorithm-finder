// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { label, describe } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'union-find', name: 'Union–find (disjoint sets)' };

export const pseudocode = [
  'every vertex starts as its own set: parent[v] ← v, size[v] ← 1',
  'for each edge u–v, in any order (direction ignored):',
  '    a ← find(u); b ← find(v)',
  '    if a = b: skip the edge (u and v are already connected)',
  '    else: hang the smaller tree under the root of the larger one',
  'find(x): follow parent pointers up to the root, then point every vertex passed straight at the root',
  'comp[v] ← find(v) for every vertex; count ← number of roots',
  'return comp and count',
];

/**
 * Disjoint-set forest with union by size and path compression. Reads the
 * edges one at a time and never builds an adjacency list. Direction is
 * ignored, so on a directed graph it finds weak components.
 * O(E α(V)) amortised.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const parent = Array.from({ length: n }, (_, v) => v);
  const size = new Array(n).fill(1);
  const edgeClass = {};
  const trace = createTrace(1500);
  let steps = 0;
  let merges = 0;

  function find(x) {
    let root = x;
    while (parent[root] !== root) {
      root = parent[root];
      steps++;
    }
    while (parent[x] !== root) {
      const next = parent[x];
      parent[x] = root;
      x = next;
    }
    return root;
  }
  // Colour each vertex by its current root, without compressing paths.
  const rootOf = (x) => {
    while (parent[x] !== x) x = parent[x];
    return x;
  };
  const snap = (extra) => {
    const roots = [];
    const colors = Array.from({ length: n }, (_, v) => {
      const r = rootOf(v);
      if (!roots.includes(r)) roots.push(r);
      return roots.indexOf(r);
    });
    const nodeLabel = {};
    for (let v = 0; v < n; v++) nodeLabel[v] = parent[v] === v ? 'root' : `→${label(graph, parent[v])}`;
    return { colors, nodeLabel, edgeClass: { ...edgeClass }, vars: { merges, 'pointer steps': steps }, ...extra };
  };

  trace.push(snap({ line: 1, note: n ? 'Every vertex is its own set, and its own root.' : 'The graph has no vertices.' }));
  graph.edges.forEach((e, id) => {
    const a = find(e.u);
    const b = find(e.v);
    if (a === b) {
      edgeClass[id] = 'muted';
      trace.push(snap({ line: 4, edge: id, current: e.u, note: `${label(graph, e.u)} and ${label(graph, e.v)} already share the root ${label(graph, a)}: skip this edge.` }));
      return;
    }
    const [big, small] = size[a] >= size[b] ? [a, b] : [b, a];
    parent[small] = big;
    size[big] += size[small];
    merges++;
    edgeClass[id] = 'chosen';
    trace.push(snap({ line: 5, edge: id, current: e.u, note: `Merge: the tree rooted at ${label(graph, small)} (size ${size[small]}) goes under ${label(graph, big)} (now size ${size[big]}).` }));
  });

  const roots = [];
  const comp = new Array(n).fill(-1);
  for (let v = 0; v < n; v++) {
    const r = find(v);
    if (!roots.includes(r)) roots.push(r);
    comp[v] = roots.indexOf(r);
  }
  const count = roots.length;
  return {
    comp,
    count,
    kind: 'weak',
    summary: { Components: count, 'Edges examined': graph.edges.length, 'Pointer steps': steps },
    trace: trace.finish(snap({ line: 8, note: `${merges} merges, ${graph.edges.length - merges} edges skipped. ${count} component${count === 1 ? '' : 's'}: ${describe(graph, comp) || 'none'}.` })),
  };
}
