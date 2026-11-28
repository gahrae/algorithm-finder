// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Steiner tree problem's code: algorithms (display order), input kind,
// example inputs and checks. Terminals are nodes with terminal: true.
import * as kmb from './kmb.js';
import * as shortestPathHeuristic from './shortest-path-heuristic.js';
import * as exact from './exact.js';
import { terminalsOf, weightOf } from './common.js';

export const algorithms = [kmb, shortestPathHeuristic, exact];

export { presets } from './presets.js';
export { view } from './view.js';

export const kind = 'graph';
export const defaults = ['kmb', 'exact'];
export const options = {
  weighted: true,
  directed: false,
  hint: "Double-click a vertex to make it a terminal (green ring) or not. The tree must connect every terminal; other vertices are optional. In Move mode, click an edge's weight to change it. Terminal marks are not kept in copied links.",
};

const tiny = (nodes, pairs) => ({
  nodes: nodes.map(([x, y, t], i) => ({ x, y, label: String.fromCharCode(65 + i), ...(t ? { terminal: true } : {}) })),
  edges: pairs.map(([u, v, w]) => ({ u, v, w })),
  directed: false,
  scale: 0.1,
});

export const edgeCases = () => [
  { name: 'empty', input: tiny([], []) },
  { name: 'no terminals', input: tiny([[100, 200], [300, 200]], [[0, 1, 4]]) },
  { name: 'one terminal', input: tiny([[100, 200, true], [300, 200]], [[0, 1, 4]]) },
  { name: 'two terminals, one edge', input: tiny([[100, 200, true], [300, 200, true]], [[0, 1, 4]]) },
  { name: 'zero-weight edge', input: tiny([[100, 200, true], [300, 200], [500, 200, true], [300, 350]], [[0, 1, 0], [1, 2, 0], [1, 3, 0]]) },
  { name: 'parallel edges', input: tiny([[100, 200, true], [300, 200, true]], [[0, 1, 4], [1, 0, 2]]) },
  { name: 'unreachable terminal', input: tiny([[100, 200, true], [300, 200], [500, 200, true]], [[0, 1, 4]]) },
];

/** Valid answer: a tree (no cycle, connected) that contains every terminal, with the right weight. */
export function validate(graph, res) {
  const ids = res.edges;
  if (!Array.isArray(ids) || ids.some((id) => !graph.edges[id])) return 'edges must be a list of edge ids';
  if (new Set(ids).size !== ids.length) return 'an edge is listed twice';
  const parent = new Map();
  const find = (x) => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x)));
  for (const id of ids) {
    const { u, v } = graph.edges[id];
    for (const x of [u, v]) if (!parent.has(x)) parent.set(x, x);
    const a = find(u);
    const b = find(v);
    if (a === b) return `edge ${id} closes a cycle`;
    parent.set(a, b);
  }
  const terms = terminalsOf(graph);
  if (terms.length >= 2) {
    for (const t of terms) if (!parent.has(t)) return `terminal ${graph.nodes[t].label ?? t} is not in the tree`;
    const root = find(terms[0]);
    for (const x of parent.keys()) if (find(x) !== root) return 'the tree is in more than one piece';
  } else if (ids.length) return 'with fewer than two terminals the best tree is empty';
  if (Math.abs(weightOf(graph, ids) - res.weight) > 1e-9) return `reported weight ${res.weight} but the edges weigh ${weightOf(graph, ids)}`;
  return null;
}

export function check(graph, res) {
  const bad = validate(graph, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'Connects every terminal' };
}

/** Against the optimum, when exact search is allowed. */
export function compare(graph, res, mod) {
  const opt = exact.solve(graph);
  if (opt.error) return null;
  if (res.weight === opt.weight) return { status: 'pass', detail: `weight ${res.weight}, optimal` };
  if (mod?.meta?.exact) return { status: 'fail', detail: `weight ${res.weight} but the optimum is ${opt.weight}` };
  return { status: 'pass', detail: `weight ${res.weight}, ${(((res.weight - opt.weight) / opt.weight) * 100).toFixed(1)}% above the optimum ${opt.weight}` };
}

export function resultsNote(graph) {
  const t = terminalsOf(graph).length;
  const others = graph.nodes.length - t;
  if (t < 2) return 'Mark at least two terminals: double-click a vertex.';
  return `${t} terminals and ${others} other vertices. Both heuristics are guaranteed within a factor 2 − 2/${t} = ${(2 - 2 / t).toFixed(2)} of the optimum.`;
}
