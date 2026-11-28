// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The clique problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as bk from './bron-kerbosch.js';
import * as pivot from './bron-kerbosch-pivot.js';
import * as greedy from './greedy.js';
import { checkVertexList, simpleEdges, neighbours } from '../vertex-cover/graph-sets.js';

export const algorithms = [bk, pivot, greedy];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['bron-kerbosch-pivot', 'greedy'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices. Green vertices are in the clique; outlined ones can still join it. Edges are read as undirected.',
};

const tiny = (pts, pairs) => ({ nodes: pts.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0.1 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'two vertices, no edge', input: tiny([[200, 200], [400, 200]], []) },
  { name: 'one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'triangle', input: tiny([[300, 80], [180, 300], [420, 300]], [[0, 1], [1, 2], [2, 0]]) },
  { name: 'self-loop and repeated edge', input: tiny([[200, 200], [400, 200]], [[0, 0], [0, 1], [1, 0]]) },
];

/** null if every two vertices of the answer are joined by an edge. */
export function validate(g, res) {
  const bad = checkVertexList(g, res);
  if (bad) return bad;
  const nb = neighbours(g);
  const vs = res.vertices;
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (!nb[vs[i]].has(vs[j])) return `${g.nodes[vs[i]].label} and ${g.nodes[vs[j]].label} are in the clique but not joined`;
  return null;
}

const optimumCache = new WeakMap();
/** Size of a largest clique, or null when the graph is too big to check. */
export function optimum(g) {
  if (g.nodes.length > bk.meta.maxN) return null;
  if (!optimumCache.has(g)) {
    const r = pivot.solve(g);
    optimumCache.set(g, r.error ? null : r.size);
  }
  return optimumCache.get(g);
}

/** Results-table column: the gap to the largest clique. */
export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Not a clique' };
  const opt = optimum(g);
  if (opt === null) return { ok: true, text: 'Clique (optimum not computed)' };
  if (res.size === opt) return { ok: true, text: 'Optimal' };
  return { ok: false, text: `${opt - res.size} fewer than the optimum (${opt})` };
}

export function compare(g, res, mod) {
  const opt = optimum(g);
  if (opt === null) return null;
  const gap = opt - res.size;
  if (mod?.meta?.exact && gap > 0) return { status: 'fail', detail: `size ${res.size}, optimum ${opt}, but meta.exact is true` };
  return { status: 'pass', detail: gap ? `size ${res.size}, ${gap} below the optimum ${opt}` : `size ${res.size}, optimal` };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  const opt = optimum(g);
  return `${n} vertices, ${simpleEdges(g).length} edges. ${opt === null ? `The optimum is only computed up to ${bk.meta.maxN} vertices.` : `Largest clique: ${opt} ${opt === 1 ? 'vertex' : 'vertices'} (Bron–Kerbosch).`}`;
}
