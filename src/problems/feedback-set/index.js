// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The feedback edge / vertex set problem's code: algorithms (display order),
// input kind, example inputs and checks. Undirected graphs only.
import * as spanningForest from './spanning-forest.js';
import * as greedyDegree from './greedy-degree.js';
import * as exactVertices from './exact-vertices.js';
import { acyclicWithout, components } from './common.js';

export const algorithms = [spanningForest, greedyDegree, exactVertices];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['greedy-degree', 'exact-vertices'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Red marks what is removed; what remains has no cycle. The first method removes edges, the other two remove vertices.',
};

const tiny = (nodes, pairs) => ({ nodes: nodes.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'triangle', input: tiny([[300, 80], [150, 320], [450, 320]], [[0, 1], [1, 2], [2, 0]]) },
  { name: 'parallel edges', input: tiny([[200, 200], [400, 200]], [[0, 1], [1, 0]]) },
  { name: 'self-loop', input: tiny([[200, 200], [400, 200]], [[0, 1], [1, 1]]) },
  { name: 'two separate triangles', input: tiny([[100, 100], [50, 300], [200, 300], [400, 100], [350, 300], [500, 300]], [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]]) },
];

/** Valid answer: after removing the reported edges or vertices, no cycle is left. */
export function validate(graph, res) {
  const ve = res.removedEdges ?? [];
  const vv = res.removedVertices ?? [];
  if (!res.removedEdges && !res.removedVertices) return 'answer must list removedEdges or removedVertices';
  if (ve.some((i) => !graph.edges[i]) || vv.some((v) => !graph.nodes[v])) return 'removed ids must exist in the graph';
  if (new Set(ve).size !== ve.length || new Set(vv).size !== vv.length) return 'an item is removed twice';
  if (!acyclicWithout(graph, vv, ve)) return 'a cycle is still left';
  return null;
}

export function check(graph, res) {
  const bad = validate(graph, res);
  if (bad) return { ok: false, text: bad };
  return { ok: true, text: 'No cycle left' };
}

/** Edge answers against the formula E − V + C; vertex answers against exact search. */
export function compare(graph, res, mod) {
  if (res.removedEdges) {
    const want = graph.edges.length - graph.nodes.length + components(graph);
    return res.removedEdges.length === want ? { status: 'pass', detail: `${want} edges, the minimum (E − V + C)` } : { status: mod?.meta?.exact ? 'fail' : 'warn', detail: `${res.removedEdges.length} edges; the minimum is ${want}` };
  }
  const opt = exactVertices.solve(graph);
  if (opt.error) return null;
  const k = res.removedVertices.length;
  const best = opt.removedVertices.length;
  if (k === best) return { status: 'pass', detail: `${k} vertices, the minimum` };
  return { status: mod?.meta?.exact ? 'fail' : 'pass', detail: `${k} vertices; the minimum is ${best}` };
}

export function resultsNote(graph) {
  const n = graph.nodes.length;
  if (!n) return null;
  const c = components(graph);
  return `${n} vertices, ${graph.edges.length} edges, ${c} connected piece${c === 1 ? '' : 's'}: the fewest edges to remove is E − V + C = ${graph.edges.length - n + c}.`;
}
