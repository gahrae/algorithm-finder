// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from './graph-sets.js';

export const meta = { id: 'greedy-degree', name: 'Greedy (largest degree first)', exact: false };

export const pseudocode = [
  'C ← ∅',
  'while some edge is left:',
  '    v ← the vertex touching the most remaining edges',
  '    add v to C; delete v and its edges',
  'return C',
];

/** Repeatedly take the vertex that covers the most uncovered edges. */
export function solve(graph) {
  return greedy(graph, false);
}

/**
 * Shared with the leaf rule: when `leaves` is true, a vertex of degree 1 is
 * handled first by taking its neighbour.
 */
export function greedy(graph, leaves) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const deg = nb.map((s) => s.size);
  const alive = new Array(n).fill(true);
  let edgesLeft = deg.reduce((a, b) => a + b, 0) / 2;
  const C = [];
  const trace = createTrace(1500);
  const view = (extra) => ({
    nodeClass: classes([C, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (!alive[e.u] || !alive[e.v] ? 'muted' : null)),
    nodeLabel: Object.fromEntries([...Array(n).keys()].filter((v) => alive[v]).map((v) => [v, `deg ${deg[v]}`])),
    vars: { '|C|': C.length, edges: edgesLeft },
    ...extra,
  });
  trace.push(view({ line: 1, note: 'Start with an empty cover. Numbers under vertices are remaining degrees.' }));
  while (edgesLeft > 0) {
    let v = -1;
    let why = '';
    if (leaves) {
      const leaf = [...Array(n).keys()].find((u) => alive[u] && deg[u] === 1);
      if (leaf !== undefined) {
        v = [...nb[leaf]].find((w) => alive[w]);
        why = `${label(graph, leaf)} has one edge left, so take its neighbour ${label(graph, v)}.`;
      }
    }
    if (v < 0) {
      for (let u = 0; u < n; u++) if (alive[u] && (v < 0 || deg[u] > deg[v])) v = u;
      why = `${label(graph, v)} touches the most remaining edges (${deg[v]}).`;
    }
    trace.push(view({ line: 3, current: v, note: why }));
    alive[v] = false;
    for (const w of nb[v])
      if (alive[w]) {
        deg[w]--;
        edgesLeft--;
      }
    C.push(v);
    trace.push(view({ line: 4, current: v, note: `Take ${label(graph, v)}. ${edgesLeft} edges left.` }));
  }
  const vertices = [...C].sort((a, b) => a - b);
  return {
    vertices,
    size: vertices.length,
    order: [...C],
    summary: { Size: vertices.length },
    stats: { picks: C.length },
    trace: trace.finish({ ...view({ line: 5 }), nodeLabel: {}, order: [...C], note: `Cover: ${labels(graph, vertices)} (${vertices.length}). #1, #2, ... show the order taken.` }),
  };
}
