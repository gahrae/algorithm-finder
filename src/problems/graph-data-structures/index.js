// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The graph data structures problem's code: algorithms (display order), input
// kind, example inputs and checks. Every representation does the same two
// jobs, a breadth-first search from s and the test "is s–t an edge?".
import * as adjacencyMatrix from './adjacency-matrix.js';
import * as adjacencyList from './adjacency-list.js';
import * as edgeList from './edge-list.js';
import { reference } from './common.js';
import * as builtinMapOfSets from './builtin-map-of-sets.js';

export const algorithms = [adjacencyMatrix, adjacencyList, edgeList, builtinMapOfSets];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['adjacency-matrix', 'adjacency-list'];
export const options = {
  weighted: false,
  source: true,
  target: true,
  hint: 'Pick a mode, then click the graph. Each structure runs a breadth-first search from the start vertex and then checks whether start and target are joined by an edge. The table shows what it reads.',
};

const node = (x, y, label) => ({ x, y, label });

export const edgeCases = () => [
  { name: 'one vertex', input: { nodes: [node(300, 200, 'A')], edges: [], directed: false, s: 0, t: 0 } },
  { name: 'two vertices, no edge', input: { nodes: [node(200, 200, 'A'), node(400, 200, 'B')], edges: [], directed: false, s: 0, t: 1 } },
  { name: 'a self-loop', input: { nodes: [node(200, 200, 'A'), node(400, 200, 'B')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }], directed: true, s: 0, t: 0 } },
  { name: 'edge the wrong way (directed)', input: { nodes: [node(200, 200, 'A'), node(400, 200, 'B')], edges: [{ u: 1, v: 0, w: 1 }], directed: true, s: 0, t: 1 } },
];

/** The vertices reached and the edge answer must match a plain BFS on the input. */
export function validate(g, res) {
  const want = reference(g, g.s, g.t);
  const got = res.reached ?? [];
  if (got.length !== want.reached.length || got.some((v, i) => v !== want.reached[i])) return `reached [${got}] but should reach [${want.reached}]`;
  if (!!res.adjacent !== want.adjacent) return `says s–t is ${res.adjacent ? '' : 'not '}an edge, which is wrong`;
  return null;
}

export function check(g, res) {
  return validate(g, res) ? { ok: false, text: 'Wrong answer' } : { ok: true, text: 'Correct' };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  const m = g.edges.length;
  return `n = ${n} vertices, m = ${m} edges (${g.directed ? 'directed' : 'undirected'}). For comparison n² = ${n * n} and n + m = ${n + m}.`;
}
