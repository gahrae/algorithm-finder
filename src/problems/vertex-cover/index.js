// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The vertex cover problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as branchAndBound from './branch-and-bound.js';
import * as matching from './matching.js';
import * as greedyDegree from './greedy-degree.js';
import * as leafRule from './leaf-rule.js';
import { checkVertexList, simpleEdges } from './graph-sets.js';

export const algorithms = [branchAndBound, matching, greedyDegree, leafRule];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['branch-and-bound', 'matching'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices. Green vertices are in the cover. Edges are read as undirected.',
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

/** null if every edge has an end in the answer. */
export function validate(g, res) {
  const bad = checkVertexList(g, res);
  if (bad) return bad;
  const C = new Set(res.vertices);
  const miss = simpleEdges(g).find((e) => !C.has(e.u) && !C.has(e.v));
  return miss ? `edge ${g.nodes[miss.u].label}–${g.nodes[miss.v].label} is not covered` : null;
}

const optimumCache = new WeakMap();
/** Size of a minimum cover, or null when the graph is too big to check. */
export function optimum(g) {
  if (g.nodes.length > branchAndBound.meta.maxN) return null;
  if (!optimumCache.has(g)) {
    const r = branchAndBound.solve(g);
    optimumCache.set(g, r.error ? null : r.size);
  }
  return optimumCache.get(g);
}

/** Results-table column: the gap to the smallest cover. */
export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Not a cover' };
  const opt = optimum(g);
  if (opt === null) return { ok: true, text: 'Valid cover (optimum not computed)' };
  if (res.size === opt) return { ok: true, text: 'Optimal' };
  return { ok: false, text: `${res.size - opt} more than the optimum (${opt})` };
}

export function compare(g, res, mod) {
  const opt = optimum(g);
  if (opt === null) return null;
  const gap = res.size - opt;
  if (mod?.meta?.exact && gap > 0) return { status: 'fail', detail: `size ${res.size}, optimum ${opt}, but meta.exact is true` };
  return { status: 'pass', detail: gap ? `size ${res.size}, ${gap} above the optimum ${opt} (ratio ${(res.size / opt).toFixed(2)})` : `size ${res.size}, optimal` };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  const m = simpleEdges(g).length;
  const opt = optimum(g);
  return `${n} vertices, ${m} edges. ${opt === null ? `The optimum is only computed up to ${branchAndBound.meta.maxN} vertices.` : `Smallest cover: ${opt} ${opt === 1 ? 'vertex' : 'vertices'} (branch and bound), so the largest independent set has ${n - opt}.`}`;
}

