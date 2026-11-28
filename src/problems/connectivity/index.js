// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The edge and vertex connectivity problem's code: algorithms (display
// order), input kind, example inputs and checks.
import * as dfsLowlink from './dfs-lowlink.js';
import * as bruteForce from './brute-force.js';
import * as flowEdge from './flow-edge.js';
import * as flowVertex from './flow-vertex.js';
import { neighbours, components, referenceAnswer } from './common.js';

export const algorithms = [dfsLowlink, bruteForce, flowEdge, flowVertex];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['dfs-lowlink', 'brute-force'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph; edges count as two-way. Orange is the vertex or edge being looked at; red marks what has been found: cut vertices, bridges or a smallest cut. Under each vertex the low-link method shows entry time / low link.',
};

const P = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'no vertices', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [P(300, 200, 'A')], edges: [], directed: false } },
  { name: 'two vertices, no edge', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B')], edges: [], directed: false } },
  { name: 'one edge', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }], directed: false } },
  { name: 'parallel edges', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }], directed: false } },
  { name: 'self-loop', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }], directed: false } },
];

const sameSet = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).every((x, i) => x === [...b].sort((p, q) => p - q)[i]);

/** Every k-subset of 0..n-1, smallest first, stopping when f returns true. */
function anySubset(n, k, f) {
  const pick = [];
  const go = (start) => {
    if (pick.length === k) return f(pick);
    for (let i = start; i < n; i++) {
      pick.push(i);
      if (go(i + 1)) return true;
      pick.pop();
    }
    return false;
  };
  return go(0);
}

/** Answers are checked against the definitions, by removing things and counting components. */
export function validate(g, res) {
  const adj = neighbours(g);
  const n = g.nodes.length;
  const base = components(adj);
  if (res.cutVertices || res.bridges) {
    const ref = referenceAnswer(g);
    if (!sameSet(res.cutVertices ?? [], ref.cutVertices)) return `cut vertices [${res.cutVertices}] but by definition they are [${ref.cutVertices}]`;
    if (!sameSet(res.bridges ?? [], ref.bridges)) return `bridges [${res.bridges}] but by definition they are [${ref.bridges}]`;
  }
  if (res.edgeConnectivity !== undefined) {
    const k = res.edgeConnectivity;
    const cut = res.minEdgeCut ?? [];
    if (cut.length !== k) return `edge connectivity ${k} but the cut has ${cut.length} edges`;
    if (n >= 2 && base === 1 && components(adj, new Set(), new Set(cut)) < 2) return 'removing the reported edges does not disconnect the graph';
    if (n >= 2 && base > 1 && k !== 0) return 'a disconnected graph has edge connectivity 0';
    const m = g.edges.length;
    if (base === 1 && m <= 30) for (let j = 1; j < k; j++) if (anySubset(m, j, (s) => components(adj, new Set(), new Set(s)) > 1)) return `${j} edges are enough to disconnect it, fewer than ${k}`;
  }
  if (res.vertexConnectivity !== undefined) {
    const k = res.vertexConnectivity;
    const cut = res.minVertexCut ?? [];
    const complete = n >= 1 && g.edges.length >= 0 && adj.every((a, v) => new Set(a.map((x) => x.to)).size === n - 1);
    if (n >= 2 && base > 1 && k !== 0) return 'a disconnected graph has vertex connectivity 0';
    if (base === 1 && complete && k !== n - 1) return `a complete graph on ${n} vertices has vertex connectivity ${n - 1}`;
    if (base === 1 && !complete && n >= 2) {
      if (cut.length !== k) return `vertex connectivity ${k} but the cut has ${cut.length} vertices`;
      if (components(adj, new Set(cut)) < 2) return 'removing the reported vertices does not disconnect the graph';
      if (n <= 14) for (let j = 1; j < k; j++) if (anySubset(n, j, (s) => components(adj, new Set(s)) > 1)) return `${j} vertices are enough to disconnect it, fewer than ${k}`;
    }
  }
  return null;
}

export function check(g, res) {
  return validate(g, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'Matches the definition' };
}

export function resultsNote(g) {
  const e = g.edges.filter((x) => x.u !== x.v).length;
  return `${g.nodes.length} vertices, ${e} edges. "Edges examined" counts every look at an edge from one of its ends, over all searches.`;
}
