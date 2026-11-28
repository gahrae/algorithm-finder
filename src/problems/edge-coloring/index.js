// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The edge colouring problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as greedy from './greedy.js';
import * as misraGries from './misra-gries.js';
import * as backtracking from './backtracking.js';
import { maxDegree } from './common.js';

export const algorithms = [greedy, misraGries, backtracking];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['greedy', 'misra-gries'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Edges that share a vertex must get different colours. Numbers on edges are colour numbers.',
};

const tiny = (nodes, pairs) => ({ nodes: nodes.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'star', input: tiny([[300, 200], [150, 100], [450, 100], [300, 350]], [[0, 1], [0, 2], [0, 3]]) },
  { name: 'triangle', input: tiny([[300, 80], [150, 320], [450, 320]], [[0, 1], [1, 2], [2, 0]]) },
  { name: 'parallel edges', input: tiny([[200, 200], [400, 200]], [[0, 1], [1, 0]]) },
  { name: 'self-loop', input: tiny([[200, 200], [400, 200]], [[0, 1], [1, 1]]) },
];

/** Valid answer: every edge has a colour, and edges that share a vertex differ. */
export function validate(graph, res) {
  const c = res.colors;
  if (!Array.isArray(c) || c.length !== graph.edges.length) return 'colors must give one colour per edge';
  if (c.some((x) => !Number.isInteger(x) || x < 0)) return 'every edge needs a colour (0, 1, 2, ...)';
  const seen = graph.nodes.map(() => new Map());
  for (const [i, e] of graph.edges.entries()) {
    for (const x of [e.u, e.v]) {
      if (seen[x].has(c[i])) return `edges ${seen[x].get(c[i])} and ${i} meet at vertex ${x} with the same colour`;
      seen[x].set(c[i], i);
    }
  }
  const k = c.length ? Math.max(...c) + 1 : 0;
  if (res.colours !== k) return `reported ${res.colours} colours but the colouring uses ${k}`;
  return null;
}

export function check(graph, res) {
  const bad = validate(graph, res);
  if (bad) return { ok: false, text: bad };
  const d = maxDegree(graph);
  const gap = res.colours - d;
  return { ok: true, text: `Proper, ${res.colours} colour${res.colours === 1 ? '' : 's'}${gap === 0 ? ' (= Δ, optimal)' : ` (Δ + ${gap})`}` };
}

/** Against the true minimum, for small inputs. */
export function compare(graph, res, mod) {
  if (graph.edges.length > 30) return null;
  const opt = backtracking.solve(graph);
  if (opt.error) return null;
  if (res.colours === opt.colours) return { status: 'pass', detail: `${res.colours} colours, the minimum` };
  if (mod?.meta?.exact) return { status: 'fail', detail: `${res.colours} colours but the minimum is ${opt.colours}` };
  return { status: 'pass', detail: `${res.colours} colours; the minimum is ${opt.colours}` };
}

export function resultsNote(graph) {
  if (!graph.edges.length) return null;
  const d = maxDegree(graph);
  return `${graph.edges.length} edges. Largest degree Δ = ${d}: every proper colouring needs at least ${d} colours, and Vizing's theorem says ${d + 1} are always enough for a simple graph.`;
}
