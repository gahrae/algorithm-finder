// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from '../vertex-cover/graph-sets.js';

export const meta = { id: 'greedy-min-degree', name: 'Greedy (fewest neighbours first)', exact: false };

export const pseudocode = [
  'S ← ∅',
  'while G has vertices:',
  '    v ← a vertex with the fewest neighbours left',
  '    S ← S + v; delete v and all its neighbours from G',
  'return S',
];

/** Take the vertex that rules out the fewest others, then repeat. */
export function solve(graph) {
  return greedySet(graph, true);
}

/** Shared with the first-fit method: minDegree false takes vertices in input order. */
export function greedySet(graph, minDegree) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const deg = nb.map((s) => s.size);
  const alive = new Array(n).fill(true);
  let left = n;
  const S = [];
  const trace = createTrace(1500);
  const removed = () => [...Array(n).keys()].filter((v) => !alive[v] && !S.includes(v));
  const view = (extra) => ({
    nodeClass: classes([removed(), 'muted'], [S, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (!alive[e.u] || !alive[e.v] ? 'muted' : null)),
    nodeLabel: minDegree ? Object.fromEntries([...Array(n).keys()].filter((v) => alive[v]).map((v) => [v, `deg ${deg[v]}`])) : undefined,
    vars: { '|S|': S.length, left },
    ...extra,
  });
  trace.push(view({ line: 1, note: minDegree ? 'Start with an empty set. Numbers under vertices are neighbours still in play.' : 'Start with an empty set.' }));
  while (left > 0) {
    let v = -1;
    for (let u = 0; u < n; u++) if (alive[u] && (v < 0 || (minDegree && deg[u] < deg[v]))) v = u;
    trace.push(view({ line: 3, current: v, note: minDegree ? `${label(graph, v)} has the fewest neighbours left (${deg[v]}).` : `${label(graph, v)} is the next vertex still in play.` }));
    S.push(v);
    const gone = [...nb[v]].filter((w) => alive[w]);
    for (const x of [v, ...gone]) {
      alive[x] = false;
      left--;
      for (const w of nb[x]) if (alive[w]) deg[w]--;
    }
    trace.push(view({ line: 4, current: v, note: `Take ${label(graph, v)}; rule out ${gone.length ? labels(graph, gone) : 'nothing'}.` }));
  }
  const vertices = [...S].sort((a, b) => a - b);
  return {
    vertices,
    size: vertices.length,
    order: [...S],
    summary: { Size: vertices.length },
    stats: { picks: S.length },
    trace: trace.finish({ ...view({ line: 5 }), nodeLabel: {}, order: [...S], note: `Independent set: ${labels(graph, vertices)} (${vertices.length}). #1, #2, ... show the order taken.` }),
  };
}
