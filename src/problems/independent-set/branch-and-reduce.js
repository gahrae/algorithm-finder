// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from '../vertex-cover/graph-sets.js';

export const meta = { id: 'branch-and-reduce', name: 'Branch and reduce (exact)', exact: true, maxN: 50 };

export const pseudocode = [
  'best ← ∅',
  'search(G, S):',
  '    while some v has ≤ 1 neighbour: S ← S + v; G ← G − v − N(v)',
  '    if G is empty: if |S| > |best|: best ← S; return',
  '    M ← a maximal matching; if |S| + |V(G)| − |M| ≤ |best|: return',
  '    v ← a vertex of largest degree in G',
  '    search(G − v − N(v), S + v)     (v is in the set)',
  '    search(G − v, S)                 (v is out)',
  'search(G, ∅); return best',
];

const BUDGET = 2_000_000;

/**
 * Branch on a vertex: it is either in the set (so its neighbours are out) or
 * out. Vertices with 0 or 1 neighbours are taken without branching, which is
 * always safe. A branch stops when even the best imaginable finish can't beat
 * the best set so far: each edge of a matching keeps at most one end.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  if (n > meta.maxN) return { error: `Branch and reduce is limited to ${meta.maxN} vertices (${n} given).` };
  const nb = neighbours(graph);
  const trace = createTrace(1500);
  const alive = new Array(n).fill(true);
  const deg = nb.map((s) => s.size);
  let aliveCount = n;
  let best = [];
  const S = [];
  let calls = 0;
  let pruned = 0;
  let reduced = 0;
  let gaveUp = false;

  const removed = () => [...Array(n).keys()].filter((v) => !alive[v] && !S.includes(v));
  const view = (extra) => ({
    nodeClass: classes([removed(), 'muted'], [S, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (!alive[e.u] || !alive[e.v] ? 'muted' : null)),
    vars: { '|S|': S.length, best: best.length, left: aliveCount, calls },
    ...extra,
  });
  trace.push(view({ line: 1, note: 'Start with an empty best set.' }));

  const kill = (v, out) => {
    alive[v] = false;
    aliveCount--;
    out.push(v);
    for (const w of nb[v]) if (alive[w]) deg[w]--;
  };
  const revive = (out) => {
    for (let i = out.length - 1; i >= 0; i--) {
      const v = out[i];
      alive[v] = true;
      aliveCount++;
      for (const w of nb[v]) if (alive[w]) deg[w]++;
    }
  };
  /** Take v into S and delete v and its live neighbours. */
  const take = (v, out) => {
    S.push(v);
    for (const w of [...nb[v]]) if (alive[w]) kill(w, out);
    kill(v, out);
  };
  const matchingSize = () => {
    const used = new Array(n).fill(false);
    let m = 0;
    for (let u = 0; u < n; u++) {
      if (!alive[u] || used[u]) continue;
      for (const w of nb[u])
        if (alive[w] && !used[w]) {
          used[u] = used[w] = true;
          m++;
          break;
        }
    }
    return m;
  };

  function search() {
    if (gaveUp) return;
    if (++calls > BUDGET) {
      gaveUp = true;
      return;
    }
    const out = [];
    const sBefore = S.length;
    for (;;) {
      let v = -1;
      for (let u = 0; u < n; u++) if (alive[u] && deg[u] <= 1) { v = u; break; }
      if (v < 0) break;
      reduced++;
      const d = deg[v];
      take(v, out);
      trace.push(view({ line: 3, current: v, note: `${label(graph, v)} has ${d === 0 ? 'no neighbours' : 'one neighbour'} left: taking it is always safe.` }));
    }
    if (aliveCount === 0) {
      if (S.length > best.length) {
        best = [...S];
        trace.push(view({ line: 4, note: `Nothing left. New best set: ${labels(graph, S)} (${S.length}).` }));
      }
    } else {
      const m = matchingSize();
      if (S.length + aliveCount - m <= best.length) {
        pruned++;
        trace.push(view({ line: 5, note: `At most ${S.length} + ${aliveCount} − ${m} = ${S.length + aliveCount - m}, since each of ${m} matched pairs keeps one end: can't beat ${best.length}.` }));
      } else {
        let v = -1;
        for (let u = 0; u < n; u++) if (alive[u] && (v < 0 || deg[u] > deg[v])) v = u;
        trace.push(view({ line: 6, current: v, note: `Branch on ${label(graph, v)} (${deg[v]} neighbours left).` }));
        const o1 = [];
        take(v, o1);
        trace.push(view({ line: 7, current: v, note: `Case 1: ${label(graph, v)} is in, so its neighbours are out.` }));
        search();
        S.pop();
        revive(o1);
        const o2 = [];
        kill(v, o2);
        trace.push(view({ line: 8, current: v, note: `Case 2: ${label(graph, v)} is out.` }));
        search();
        revive(o2);
      }
    }
    S.length = sBefore;
    revive(out);
  }
  search();
  if (gaveUp) return { error: `Branch and reduce gave up after ${BUDGET.toLocaleString()} calls. Try a smaller or sparser graph.` };

  const vertices = [...best].sort((a, b) => a - b);
  const inS = new Set(vertices);
  return {
    vertices,
    size: vertices.length,
    summary: { Size: vertices.length, 'Search calls': calls, Pruned: pruned },
    stats: { calls, pruned, reduced },
    trace: trace.finish({
      line: 9,
      nodeClass: classes([vertices, 'chosen']),
      edgeClass: edgeClasses(graph, (e) => (inS.has(e.u) || inS.has(e.v) ? null : 'muted')),
      vars: { size: vertices.length, calls },
      note: `Largest independent set: ${labels(graph, vertices)} (${vertices.length}), after ${calls} search calls.`,
    }),
  };
}
