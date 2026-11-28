// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The transitive closure and reduction problem's code: algorithms (display
// order), input kind, example inputs and checks.
import * as warshall from './warshall.js';
import * as dfsEach from './dfs-each.js';
import * as dagReduction from './dag-reduction.js';
import { referenceReach, countPairs, emptyReach } from './common.js';

export const algorithms = [warshall, dfsEach, dagReduction];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['warshall', 'dfs-each'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Edges point from the first vertex you click to the second. The table under the drawing is the closure: a 1 means the row vertex can reach the column vertex.',
};

const dot = (x, y) => ({ x, y, label: 'A' });

export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: true, scale: 0.1 } },
  { name: 'one vertex', input: { nodes: [dot(300, 200)], edges: [], directed: true, scale: 0.1 } },
  { name: 'self-loop', input: { nodes: [dot(300, 200)], edges: [{ u: 0, v: 0, w: 1 }], directed: true, scale: 0.1 } },
  { name: 'two vertices, no edge', input: { nodes: [dot(200, 200), { x: 400, y: 200, label: 'B' }], edges: [], directed: true, scale: 0.1 } },
  { name: 'parallel edges', input: { nodes: [dot(200, 200), { x: 400, y: 200, label: 'B' }], edges: [{ u: 0, v: 1, w: 1 }, { u: 0, v: 1, w: 1 }], directed: true, scale: 0.1 } },
  { name: 'undirected pair', input: { nodes: [dot(200, 200), { x: 400, y: 200, label: 'B' }], edges: [{ u: 0, v: 1, w: 1 }], directed: false, scale: 0.1 } },
];

/** Closure of a set of edge ids, for checking a reduction. */
function closureOf(graph, ids) {
  return referenceReach({ ...graph, edges: ids.map((i) => graph.edges[i]) });
}

const same = (a, b) => a.length === b.length && a.every((row, u) => row.length === b[u].length && row.every((x, v) => x === b[u][v]));

/** null when the closure is right and, if a reduction is given, it keeps reachability with no spare edge. */
export function validate(graph, res) {
  const want = referenceReach(graph);
  if (!Array.isArray(res.reach) || !same(res.reach.map((r) => r.map(Boolean)), want)) return 'reach matrix differs from a breadth-first search from every vertex';
  if (res.kept) {
    if (res.kept.some((i) => !graph.edges[i])) return 'reduction uses an edge that is not in the graph';
    if (!same(closureOf(graph, res.kept), want)) return 'the kept edges do not give the same reachability';
    for (const i of res.kept) if (same(closureOf(graph, res.kept.filter((j) => j !== i)), want)) return `kept edge ${i} could be removed`;
  }
  return null;
}

export function check(graph, res) {
  if (validate(graph, res)) return { ok: false, text: 'Wrong closure' };
  return { ok: true, text: res.kept ? `Closure right; ${res.kept.length} edges are enough` : 'Closure right' };
}

export function resultsNote(graph) {
  const n = graph.nodes.length;
  const pairs = countPairs(n ? referenceReach(graph) : emptyReach(0));
  return `${n} vertices, ${graph.edges.length} ${graph.directed ? 'directed' : 'undirected'} edges, ${pairs} of the ${n * (n - 1)} ordered pairs are connected by a path. For reference, n³ = ${n ** 3}.`;
}
