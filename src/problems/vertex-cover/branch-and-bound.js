// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from './graph-sets.js';

export const meta = { id: 'branch-and-bound', name: 'Branch and bound (exact)', exact: true, maxN: 50 };

export const pseudocode = [
  'best ← every vertex   (always a cover)',
  'search(G, C):',
  '    if G has no edges: if |C| < |best|: best ← C; return',
  '    if |C| + ⌈edges(G) ÷ maxdegree(G)⌉ ≥ |best|: return',
  '    v ← a vertex of largest degree in G',
  '    search(G − v, C + v)           (v is in the cover)',
  '    search(G − N(v), C + N(v))     (v is out: neighbours in)',
  'search(G, ∅); return best',
];

const BUDGET = 2_000_000;

/**
 * Bounded search tree: every edge at v is covered either by v or by all of
 * v's neighbours, so try both. Prune a branch when even the most optimistic
 * finish (each further vertex covering maxdegree edges) can't beat the best.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  if (n > meta.maxN) return { error: `Branch and bound is limited to ${meta.maxN} vertices (${n} given).` };
  const nb = neighbours(graph);
  const trace = createTrace(1500);
  const alive = new Array(n).fill(true);
  const deg = nb.map((s) => s.size);
  let edgesLeft = deg.reduce((a, b) => a + b, 0) / 2;
  let best = [...Array(n).keys()];
  const C = [];
  let calls = 0;
  let pruned = 0;
  let gaveUp = false;
  let first = null; // size of the first cover found (the greedy one)

  const removed = () => [...Array(n).keys()].filter((v) => !alive[v] && !C.includes(v));
  const view = (extra) => ({
    nodeClass: classes([removed(), 'muted'], [C, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (!alive[e.u] || !alive[e.v] ? 'muted' : null)),
    vars: { '|C|': C.length, best: best.length, edges: edgesLeft, calls },
    ...extra,
  });
  trace.push(view({ line: 1, note: `Start with every vertex as the best cover so far (${n}).` }));

  const kill = (v, out) => {
    alive[v] = false;
    out.push(v);
    for (const w of nb[v])
      if (alive[w]) {
        deg[w]--;
        edgesLeft--;
      }
  };
  const revive = (out) => {
    for (let i = out.length - 1; i >= 0; i--) {
      const v = out[i];
      alive[v] = true;
      for (const w of nb[v])
        if (alive[w]) {
          deg[w]++;
          edgesLeft++;
        }
    }
  };

  function search() {
    if (gaveUp) return;
    if (++calls > BUDGET) {
      gaveUp = true;
      return;
    }
    if (edgesLeft === 0) {
      if (C.length < best.length) {
        best = [...C];
        if (first === null) first = C.length;
        trace.push(view({ line: 3, note: `Every edge is covered. New best cover: ${labels(graph, C)} (${C.length}).` }));
      }
      return;
    }
    let v = -1;
    for (let u = 0; u < n; u++) if (alive[u] && (v < 0 || deg[u] > deg[v])) v = u;
    if (C.length + Math.ceil(edgesLeft / deg[v]) >= best.length) {
      pruned++;
      trace.push(view({ line: 4, note: `${C.length} chosen and ${edgesLeft} edges left, each vertex covers at most ${deg[v]}: can't beat ${best.length}. Back up.` }));
      return;
    }
    trace.push(view({ line: 5, current: v, note: `Branch on ${label(graph, v)}, which touches ${deg[v]} remaining edges.` }));
    const out = [];
    kill(v, out);
    C.push(v);
    trace.push(view({ line: 6, current: v, note: `Case 1: ${label(graph, v)} is in the cover.` }));
    search();
    C.pop();
    revive(out);
    const out2 = [];
    const nbrs = [...nb[v]].filter((w) => alive[w]);
    for (const w of nbrs) {
      kill(w, out2);
      C.push(w);
    }
    kill(v, out2); // v now has no edges left; drop it
    trace.push(view({ line: 7, current: v, note: `Case 2: ${label(graph, v)} is out, so its neighbours ${labels(graph, nbrs)} are in.` }));
    search();
    C.length -= nbrs.length;
    revive(out2);
  }
  search();
  if (gaveUp) return { error: `Branch and bound gave up after ${BUDGET.toLocaleString()} calls. Try a smaller or sparser graph.` };

  const vertices = [...best].sort((a, b) => a - b);
  const inC = new Set(vertices);
  return {
    vertices,
    size: vertices.length,
    summary: { Size: vertices.length, 'Search calls': calls, Pruned: pruned },
    stats: { calls, pruned, first: first ?? vertices.length },
    trace: trace.finish({
      line: 8,
      nodeClass: classes([vertices, 'chosen']),
      edgeClass: edgeClasses(graph, (e) => (inC.has(e.u) && inC.has(e.v) ? 'chosen' : null)),
      vars: { size: vertices.length, calls },
      note: `Smallest cover: ${labels(graph, vertices)} (${vertices.length} vertices), after ${calls} search calls.`,
    }),
  };
}
