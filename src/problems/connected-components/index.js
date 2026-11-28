// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The connected components problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as dfs from './dfs.js';
import * as bfs from './bfs.js';
import * as unionFind from './union-find.js';
import * as kosaraju from './kosaraju.js';
import * as tarjan from './tarjan.js';
import { outArcs, bothWays } from './common.js';

export const algorithms = [dfs, bfs, unionFind, kosaraju, tarjan];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['dfs', 'tarjan'];
export const options = {
  weighted: false,
  hint: 'Pick a mode, then click the graph. Tick "Directed" to make edges one-way. Colours and the labels under vertices show which component each vertex is in.',
};

export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [{ x: 300, y: 200, label: 'A' }], edges: [], directed: false } },
  { name: 'two vertices, no edge', input: { nodes: [{ x: 200, y: 200, label: 'A' }, { x: 400, y: 200, label: 'B' }], edges: [], directed: true } },
  { name: 'self-loop and parallel edges', input: { nodes: [{ x: 200, y: 200, label: 'A' }, { x: 400, y: 200, label: 'B' }], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }, { u: 0, v: 1, w: 1 }], directed: true } },
];

/** Vertices reachable from s using the given arcs. */
function reach(adj, s) {
  const seen = new Uint8Array(adj.length);
  const stack = [s];
  seen[s] = 1;
  while (stack.length) for (const a of adj[stack.pop()]) if (!seen[a.v]) (seen[a.v] = 1), stack.push(a.v);
  return seen;
}

/**
 * Reference answer by brute force: u and v are together when each reaches
 * the other (strong), or when they are joined ignoring direction (weak).
 */
export function together(graph, kindOf) {
  const adj = kindOf === 'weak' ? bothWays(graph) : outArcs(graph);
  const r = graph.nodes.map((_, v) => reach(adj, v));
  return (u, v) => r[u][v] === 1 && r[v][u] === 1;
}

/** Valid answer: comp puts two vertices together exactly when they belong together. */
export function validate(graph, res) {
  const n = graph.nodes.length;
  if (!Array.isArray(res.comp) || res.comp.length !== n) return 'comp must give a component for every vertex';
  if (res.comp.some((c) => !Number.isInteger(c) || c < 0)) return 'every vertex needs a component number';
  if (new Set(res.comp).size !== res.count) return `count ${res.count} but comp uses ${new Set(res.comp).size} numbers`;
  const same = together(graph, res.kind === 'strong' ? 'strong' : 'weak');
  for (let u = 0; u < n; u++)
    for (let v = u + 1; v < n; v++)
      if (same(u, v) !== (res.comp[u] === res.comp[v])) return `vertices ${u} and ${v} are ${same(u, v) ? '' : 'not '}in the same ${res.kind} component`;
  return null;
}

export function check(graph, res) {
  if (validate(graph, res)) return { ok: false, text: 'Wrong grouping' };
  const what = !graph.directed ? 'components' : res.kind === 'strong' ? 'strong components' : 'weak components (direction ignored)';
  return { ok: true, text: `Correct ${what}` };
}

export function resultsNote(graph) {
  const n = graph.nodes.length;
  const m = graph.edges.length;
  return `${n} vertices, ${m} ${graph.directed ? 'directed' : 'undirected'} edges.${graph.directed ? ' Search and union–find ignore direction (weak components); Kosaraju–Sharir and Tarjan follow it (strong components).' : ' On an undirected graph every method finds the same components.'}`;
}
