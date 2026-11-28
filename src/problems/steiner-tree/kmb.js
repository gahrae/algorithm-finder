// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { adjacency, dijkstra, pathEdges, kruskal, pruneLeaves, terminalsOf, label, answer, disconnected, negativeError, weightOf } from './common.js';

export const meta = { id: 'kmb', name: 'Shortest-path MST (Kou–Markowsky–Berman)' };

export const pseudocode = [
  'for each terminal t: find shortest paths from t to every vertex',
  'build the complete graph on the terminals, weighted by shortest-path distance',
  'take a minimum spanning tree of that graph',
  'replace each of its edges by the shortest path it stands for',
  'take a minimum spanning tree of the edges used',
  'remove leaves that are not terminals, until none are left',
  'return the tree',
];

/** 2 − 2/t approximation via the metric closure of the terminals. O(t · E log V). */
export function solve(graph) {
  const bad = negativeError(graph);
  if (bad) return { error: bad };
  const adj = adjacency(graph);
  const terms = terminalsOf(graph);
  const trace = createTrace(1500);
  const cut = disconnected(graph, adj, terms);
  if (cut) return { error: cut };
  const t = terms.length;
  if (t < 2) {
    trace.push({ line: 1, note: t ? 'Only one terminal: nothing to connect.' : 'No terminals marked. Double-click vertices to mark them.' });
    return answer(graph, [], trace, 7, 'The empty tree.');
  }

  // 1. Shortest paths from every terminal.
  const sp = terms.map((s) => dijkstra(graph, adj, [s]));
  const D = terms.map((_, i) => terms.map((v) => sp[i].dist[v]));
  terms.forEach((s, i) =>
    trace.push({
      line: 1,
      current: s,
      dist: sp[i].dist,
      prev: sp[i].via,
      note: `Shortest paths from terminal ${label(graph, s)}.`,
    }),
  );
  trace.push({
    line: 2,
    table: { title: 'Shortest-path distances between terminals', rows: terms.map((v) => label(graph, v)), cols: terms.map((v) => label(graph, v)), cells: D },
    note: 'This table is the complete graph on the terminals (the metric closure).',
  });

  // 2. Prim's MST on the terminal distance table.
  const inTree = new Array(t).fill(false);
  const best = new Array(t).fill(Infinity);
  const from = new Array(t).fill(-1);
  best[0] = 0;
  const union = new Set();
  const closurePairs = [];
  for (let k = 0; k < t; k++) {
    let i = -1;
    for (let j = 0; j < t; j++) if (!inTree[j] && (i < 0 || best[j] < best[i])) i = j;
    inTree[i] = true;
    if (from[i] >= 0) {
      closurePairs.push([from[i], i]);
      const path = pathEdges(graph, sp[from[i]].via, terms[i]);
      for (const id of path) union.add(id);
      trace.push({
        line: 4,
        edgeClass: Object.fromEntries([...union].map((id) => [id, path.includes(id) ? 'hot' : 'good'])),
        vars: { 'closure tree weight': closurePairs.reduce((s, [a, b]) => s + D[a][b], 0) },
        note: `Join ${label(graph, terms[from[i]])} and ${label(graph, terms[i])} by their shortest path, length ${D[from[i]][i]}.`,
      });
    }
    for (let j = 0; j < t; j++) if (!inTree[j] && D[i][j] < best[j]) {
      best[j] = D[i][j];
      from[j] = i;
    }
  }

  // 3. MST of the union of paths, then prune non-terminal leaves.
  const tree = kruskal(graph, union);
  trace.push({ line: 5, edgeClass: Object.fromEntries(tree.map((id) => [id, 'good'])), vars: { weight: weightOf(graph, tree) }, note: 'A minimum spanning tree of the edges used, in case the paths overlap into a cycle.' });
  const isT = graph.nodes.map((n) => !!n.terminal);
  const pruned = pruneLeaves(graph, tree, isT);
  return answer(graph, pruned, trace, 7, `Tree of weight ${weightOf(graph, pruned)}. The terminal tree above weighed ${closurePairs.reduce((s, [a, b]) => s + D[a][b], 0)}; overlapping paths can only make the real tree lighter.`);
}
