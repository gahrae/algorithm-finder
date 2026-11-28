// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The independent set problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as branchAndReduce from './branch-and-reduce.js';
import * as greedyMinDegree from './greedy-min-degree.js';
import * as firstFit from './first-fit.js';
import { checkVertexList, simpleEdges } from '../vertex-cover/graph-sets.js';

export const algorithms = [branchAndReduce, greedyMinDegree, firstFit];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['branch-and-reduce', 'greedy-min-degree'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices. Green vertices are in the set; grey ones were ruled out. Edges are read as undirected.',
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

/** null if no edge joins two vertices of the answer, and nothing more could be added. */
export function validate(g, res) {
  const bad = checkVertexList(g, res);
  if (bad) return bad;
  const S = new Set(res.vertices);
  const inside = simpleEdges(g).find((e) => S.has(e.u) && S.has(e.v));
  return inside ? `${g.nodes[inside.u].label} and ${g.nodes[inside.v].label} are both in the set but joined by an edge` : null;
}

const optimumCache = new WeakMap();
/** Size of a largest independent set, or null when the graph is too big to check. */
export function optimum(g) {
  if (g.nodes.length > branchAndReduce.meta.maxN) return null;
  if (!optimumCache.has(g)) {
    const r = branchAndReduce.solve(g);
    optimumCache.set(g, r.error ? null : r.size);
  }
  return optimumCache.get(g);
}

/** Results-table column: the gap to the largest set. */
export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Not independent' };
  const opt = optimum(g);
  if (opt === null) return { ok: true, text: 'Independent (optimum not computed)' };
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
  return `${n} vertices, ${simpleEdges(g).length} edges. ${opt === null ? `The optimum is only computed up to ${branchAndReduce.meta.maxN} vertices.` : `Largest independent set: ${opt} (branch and reduce), so the smallest vertex cover has ${n - opt}.`}`;
}
