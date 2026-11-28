// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The minimum spanning tree problem's code: algorithms (display order),
// input kind, example inputs and checks.
import * as kruskal from './kruskal.js';
import * as prim from './prim.js';
import * as boruvka from './boruvka.js';
import { UnionFind, countComponents, minimumForestWeight, treeWeight } from './common.js';

export const algorithms = [kruskal, prim, boruvka];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['kruskal', 'prim'];
export const options = {
  weighted: true,
  directed: false,
  hint: "Pick a mode, then click the graph. In Move mode, drag vertices, or click an edge's weight to type a new one. Edges are undirected. Green edges are in the tree; faded ones were rejected.",
};

const pt = (x, y, label) => ({ x, y, label });

export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [pt(300, 200, 'A')], edges: [], directed: false } },
  { name: 'two vertices, no edge', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [], directed: false } },
  { name: 'two parallel edges', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 5 }, { u: 1, v: 0, w: 2 }], directed: false } },
  { name: 'self-loop', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [{ u: 0, v: 0, w: -3 }, { u: 0, v: 1, w: 1 }], directed: false } },
];

/** A valid answer is a spanning forest (one tree per component) of minimum total weight. */
export function validate(g, res) {
  const tree = res.tree ?? [];
  const uf = new UnionFind(g.nodes.length);
  for (const id of tree) {
    const e = g.edges[id];
    if (!e) return `edge ${id} does not exist`;
    if (!uf.union(e.u, e.v)) return `edge ${id} closes a cycle`;
  }
  const want = g.nodes.length - countComponents(g);
  if (tree.length !== want) return `${tree.length} edges, but a spanning forest of this graph has ${want}`;
  if (treeWeight(g, tree) !== res.weight) return `reported weight ${res.weight}, but the edges weigh ${treeWeight(g, tree)}`;
  const best = minimumForestWeight(g);
  if (res.weight !== best) return `weight ${res.weight}, but the minimum is ${best}`;
  return null;
}

export function check(g, res) {
  const bad = validate(g, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: 'Minimum' };
}

export function resultsNote(g) {
  const c = countComponents(g);
  return `${g.nodes.length} vertices, ${g.edges.length} edges.${c > 1 ? ` The graph has ${c} separate parts, so the answer is a spanning forest.` : ''} "Check" compares the weight with an independent O(V²) computation.`;
}
