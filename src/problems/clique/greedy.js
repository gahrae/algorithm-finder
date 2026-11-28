// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from '../vertex-cover/graph-sets.js';

export const meta = { id: 'greedy', name: 'Greedy (best-connected candidate first)', exact: false };

export const pseudocode = [
  'R ← ∅; P ← all vertices   (P: joined to all of R)',
  'while P is not empty:',
  '    v ← the vertex of P with the most neighbours in P',
  '    R ← R + v; P ← P ∩ N(v)',
  'return R',
];

/** Grow one clique, always adding the candidate that keeps the most candidates. */
export function solve(graph) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const trace = createTrace(1500);
  const R = [];
  let P = [...Array(n).keys()];
  const view = (extra) => ({
    nodeClass: classes([[...Array(n).keys()], 'muted'], [P, 'accent'], [R, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (R.includes(e.u) && R.includes(e.v) ? 'chosen' : null)),
    vars: { '|R|': R.length, '|P|': P.length },
    ...extra,
  });
  trace.push(view({ line: 1, note: 'Every vertex is a candidate.' }));
  while (P.length) {
    let v = -1;
    let most = -1;
    const inP = new Set(P);
    const score = {};
    for (const u of P) {
      let c = 0;
      for (const w of nb[u]) if (inP.has(w)) c++;
      score[u] = c;
      if (c > most) {
        most = c;
        v = u;
      }
    }
    trace.push(view({ line: 3, current: v, nodeLabel: Object.fromEntries(P.map((u) => [u, String(score[u])])), note: `${label(graph, v)} is joined to ${most} other candidate${most === 1 ? '' : 's'}, the most.` }));
    R.push(v);
    P = P.filter((w) => nb[v].has(w));
    trace.push(view({ line: 4, current: v, note: `Add ${label(graph, v)}. Candidates left: ${labels(graph, P)}.` }));
  }
  const vertices = [...R].sort((a, b) => a - b);
  return {
    vertices,
    size: vertices.length,
    order: [...R],
    summary: { Size: vertices.length },
    stats: { picks: R.length },
    trace: trace.finish({ ...view({ line: 5 }), nodeClass: classes([vertices, 'chosen']), order: [...R], note: n ? `Clique: ${labels(graph, vertices)} (${vertices.length}). Nothing more can be added.` : 'The graph is empty.' }),
  };
}
