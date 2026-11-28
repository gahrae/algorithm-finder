// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, labels, label, classes, edgeClasses } from '../vertex-cover/graph-sets.js';

export const meta = { id: 'bron-kerbosch', name: 'Bron–Kerbosch (no pivot)', exact: true, maxN: 50 };

export const pseudocode = [
  'expand(R, P, X):     (R clique, P candidates, X tried)',
  '    if P and X are empty: R is maximal; keep it if largest',
  '    for each v in P:',
  '        expand(R + v, P ∩ N(v), X ∩ N(v))',
  '        move v from P to X',
  'expand(∅, all vertices, ∅); return the largest clique kept',
];

/** List every maximal clique by backtracking, and keep the largest. */
export function solve(graph) {
  return bronKerbosch(graph, false);
}

const BUDGET = 2_000_000;

/**
 * Shared by both versions. With `pivot`, choose u in P ∪ X with the most
 * neighbours in P and only try v in P that are not neighbours of u: any
 * maximal clique through a neighbour of u is found from u or a non-neighbour.
 */
export function bronKerbosch(graph, pivot) {
  const n = graph.nodes.length;
  const name = pivot ? 'Bron–Kerbosch with pivoting' : 'Bron–Kerbosch';
  if (n > meta.maxN) return { error: `${name} is limited to ${meta.maxN} vertices (${n} given).` };
  const nb = neighbours(graph);
  const trace = createTrace(1500);
  const L = pivot ? { report: 2, pivot: 3, loop: 4, call: 5, move: 6, done: 7 } : { report: 2, loop: 3, call: 4, move: 5, done: 6 };
  let best = [];
  let calls = 0;
  let maximal = 0;
  let gaveUp = false;

  const view = (R, P, X, extra) => ({
    nodeClass: classes([[...Array(n).keys()], 'muted'], [X, 'done'], [P, 'accent'], [R, 'chosen']),
    edgeClass: edgeClasses(graph, (e) => (R.includes(e.u) && R.includes(e.v) ? 'chosen' : null)),
    vars: { '|R|': R.length, '|P|': P.length, '|X|': X.length, best: best.length, calls, maximal },
    list: [...R.map((v) => ({ text: label(graph, v), cls: 'good' })), ...P.map((v) => ({ text: label(graph, v), cls: 'accent' })), ...X.map((v) => ({ text: label(graph, v), cls: 'done' }))],
    listTitle: 'R (clique) · P (candidates) · X (tried)',
    ...extra,
  });

  function expand(R, P, X) {
    if (gaveUp) return;
    if (++calls > BUDGET) {
      gaveUp = true;
      return;
    }
    if (P.length === 0 && X.length === 0) {
      maximal++;
      const better = R.length > best.length;
      if (better) best = [...R];
      trace.push(view(R, P, X, { line: L.report, note: `{${labels(graph, R)}} is a maximal clique${better ? `, the largest so far (${R.length})` : ''}.` }));
      return;
    }
    let candidates = [...P];
    if (pivot) {
      let u = -1;
      let most = -1;
      for (const w of [...P, ...X]) {
        let c = 0;
        for (const p of P) if (nb[w].has(p)) c++;
        if (c > most) {
          most = c;
          u = w;
        }
      }
      candidates = P.filter((v) => !nb[u].has(v));
      trace.push(view(R, P, X, { line: L.pivot, current: u, note: `Pivot ${label(graph, u)}: skip its ${most} neighbours in P; try only ${labels(graph, candidates)}.` }));
    }
    P = [...P];
    X = [...X];
    for (const v of candidates) {
      trace.push(view(R, P, X, { line: L.call, current: v, note: `Add ${label(graph, v)} to the clique.` }));
      expand([...R, v], P.filter((w) => nb[v].has(w)), X.filter((w) => nb[v].has(w)));
      P = P.filter((w) => w !== v);
      X.push(v);
      trace.push(view(R, P, X, { line: L.move, current: v, note: `Every maximal clique with ${label(graph, v)} here has been found; mark it as tried.` }));
    }
  }
  if (n > 0) expand([], [...Array(n).keys()], []);
  if (gaveUp) return { error: `${name} gave up after ${BUDGET.toLocaleString()} calls. Try a smaller or sparser graph.` };

  const vertices = [...best].sort((a, b) => a - b);
  const inR = new Set(vertices);
  return {
    vertices,
    size: vertices.length,
    summary: { Size: vertices.length, 'Recursive calls': calls, 'Maximal cliques': maximal },
    stats: { calls, maximal },
    trace: trace.finish({
      line: L.done,
      nodeClass: classes([vertices, 'chosen']),
      edgeClass: edgeClasses(graph, (e) => (inR.has(e.u) && inR.has(e.v) ? 'chosen' : null)),
      vars: { size: vertices.length, calls, maximal },
      note: n ? `Largest clique: ${labels(graph, vertices)} (${vertices.length}). ${maximal} maximal cliques in ${calls} calls.` : 'The graph is empty.',
    }),
  };
}
