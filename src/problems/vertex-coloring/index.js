// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The vertex colouring problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as greedy from './greedy.js';
import * as welshPowell from './welsh-powell.js';
import * as dsatur from './dsatur.js';
import * as backtracking from './backtracking.js';
import { neighbours, maxDegree } from './common.js';

export const algorithms = [greedy, welshPowell, dsatur, backtracking];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['greedy', 'dsatur'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Edges are conflicts: their two ends must get different colours. Numbers under vertices are colour numbers.',
};

const tiny = (nodes, pairs) => ({ nodes: nodes.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'no edges', input: tiny([[100, 200], [300, 200], [500, 200]], []) },
  { name: 'one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'parallel edges', input: tiny([[200, 200], [400, 200]], [[0, 1], [1, 0]]) },
  { name: 'triangle', input: tiny([[300, 80], [150, 320], [450, 320]], [[0, 1], [1, 2], [2, 0]]) },
];

/** Valid answer: every vertex has a colour, and no edge joins two vertices of the same colour. */
export function validate(graph, res) {
  const c = res.colors;
  if (!Array.isArray(c) || c.length !== graph.nodes.length) return 'colors must give one colour per vertex';
  if (c.some((x) => !Number.isInteger(x) || x < 0)) return 'every vertex needs a colour (0, 1, 2, ...)';
  for (const e of graph.edges) if (e.u !== e.v && c[e.u] === c[e.v]) return `edge ${e.u}–${e.v} joins two vertices with colour ${c[e.u] + 1}`;
  const k = c.length ? Math.max(...c) + 1 : 0;
  if (res.colours !== k) return `reported ${res.colours} colours but the colouring uses ${k}`;
  return null;
}

export function check(graph, res) {
  const bad = validate(graph, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: `Proper, ${res.colours} colour${res.colours === 1 ? '' : 's'}` };
}

const EXACT_LIMIT = 16;

/** Against the true minimum (exact search), for small inputs. */
export function compare(graph, res, mod) {
  if (graph.nodes.length > EXACT_LIMIT) return null;
  const opt = backtracking.solve(graph);
  if (opt.error) return null;
  if (res.colours === opt.colours) return { status: 'pass', detail: `${res.colours} colours, the minimum` };
  if (mod?.meta?.exact) return { status: 'fail', detail: `${res.colours} colours but the minimum is ${opt.colours}` };
  return { status: 'pass', detail: `${res.colours} colours; the minimum is ${opt.colours}` };
}

export function resultsNote(graph) {
  const n = graph.nodes.length;
  if (!n) return null;
  const d = maxDegree(graph);
  const m = neighbours(graph).reduce((s, x) => s + x.size, 0) / 2;
  return `${n} vertices, ${m} edges. Largest degree Δ = ${d}, so any greedy order uses at most Δ + 1 = ${d + 1} colours.`;
}
