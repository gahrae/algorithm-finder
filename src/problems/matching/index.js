// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The matching problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as greedy from './greedy.js';
import * as augmentingPath from './augmenting-path.js';
import * as hopcroftKarp from './hopcroft-karp.js';
import * as blossom from './blossom.js';

export const algorithms = [greedy, augmentingPath, hopcroftKarp, blossom];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['greedy', 'augmenting-path'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Matched edges turn green. The bipartite methods label the two sides L and R, and refuse a graph with an odd cycle.',
};

const v = (x, y, label) => ({ x, y, label });

export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: false, scale: 0.1 } },
  { name: 'one vertex', input: { nodes: [v(300, 200, 'A')], edges: [], directed: false, scale: 0.1 } },
  { name: 'self-loop', input: { nodes: [v(300, 200, 'A')], edges: [{ u: 0, v: 0, w: 1 }], directed: false, scale: 0.1 } },
  { name: 'one edge', input: { nodes: [v(200, 200, 'A'), v(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }], directed: false, scale: 0.1 } },
  { name: 'parallel edges', input: { nodes: [v(200, 200, 'A'), v(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }], directed: false, scale: 0.1 } },
  { name: 'triangle', input: { nodes: [v(200, 100, 'A'), v(400, 100, 'B'), v(300, 300, 'C')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 }], directed: false, scale: 0.1 } },
  { name: 'marked directed', input: { nodes: [v(200, 200, 'A'), v(400, 200, 'B'), v(300, 300, 'C')], edges: [{ u: 0, v: 1, w: 1 }, { u: 2, v: 1, w: 1 }], directed: true, scale: 0.1 } },
];

/** null if `matching` is a set of real edges with no shared vertex and size agrees. */
export function validate(graph, res) {
  const ids = res.matching ?? [];
  const used = new Set();
  for (const id of ids) {
    const e = graph.edges[id];
    if (!e) return `edge ${id} is not in the graph`;
    if (e.u === e.v) return 'a self-loop cannot be matched';
    if (used.has(e.u) || used.has(e.v)) return `vertex ${graph.nodes[used.has(e.u) ? e.u : e.v].label} is matched twice`;
    used.add(e.u);
    used.add(e.v);
  }
  if (res.size !== ids.length) return `size ${res.size} but ${ids.length} edges`;
  // Every method here at least returns a maximal matching.
  for (const e of graph.edges) if (e.u !== e.v && !used.has(e.u) && !used.has(e.v)) return `edge ${graph.nodes[e.u].label} – ${graph.nodes[e.v].label} could still be added`;
  return null;
}

/** Size of a maximum matching, by the blossom algorithm. */
export function maximumSize(graph) {
  return blossom.solve(graph).size;
}

export function check(graph, res) {
  const bad = validate(graph, res);
  if (bad) return { ok: false, text: 'Not a matching' };
  const max = maximumSize(graph);
  return res.size === max ? { ok: true, text: `Maximum (${max})` } : { ok: false, text: `Maximal only: ${res.size} of ${max}` };
}

export function compare(graph, res) {
  const max = maximumSize(graph);
  return res.size === max ? { status: 'pass', detail: `${res.size} pairs, the maximum` } : { status: 'warn', detail: `${res.size} pairs; the maximum is ${max}` };
}

export function resultsNote(graph) {
  const n = graph.nodes.length;
  return `${n} vertices, ${graph.edges.length} edges. No matching can have more than ${Math.floor(n / 2)} pairs (half the vertices).`;
}
