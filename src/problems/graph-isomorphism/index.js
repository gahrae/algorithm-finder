// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The graph isomorphism problem's code: algorithms (display order), input
// kind, example inputs and checks. One drawing holds both graphs: G left of
// the middle line, H right of it.
import * as bruteForce from './brute-force.js';
import * as degreeBacktracking from './degree-backtracking.js';
import * as colourRefinement from './colour-refinement.js';
import * as refinedBacktracking from './refined-backtracking.js';
import { split, label } from './iso.js';

export const algorithms = [bruteForce, degreeBacktracking, colourRefinement, refinedBacktracking];

export { presets } from './presets.js';
export { view } from './view.js';

export const kind = 'graph';
export const defaults = ['brute-force', 'colour-refinement'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Vertices left of the dashed line form graph G, the rest form graph H. Drag a vertex across the line to move it to the other graph. Edges must not cross the line. Same colour = matched vertices.',
};

const two = (gPos, gPairs, hPos, hPairs) => ({
  nodes: [...gPos.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), ...hPos.map(([x, y], i) => ({ x, y, label: String(i + 1) }))],
  edges: [...gPairs.map(([u, v]) => ({ u, v, w: 1 })), ...hPairs.map(([u, v]) => ({ u: u + gPos.length, v: v + gPos.length, w: 1 }))],
  directed: false,
  scale: 0,
});

export const edgeCases = () => [
  { name: 'empty', input: two([], [], [], []) },
  { name: 'only G', input: two([[100, 200]], [], [], []) },
  { name: 'one vertex each', input: two([[100, 200]], [], [[400, 200]], []) },
  { name: 'edge vs no edge', input: two([[100, 100], [100, 300]], [[0, 1]], [[400, 100], [400, 300]], []) },
  { name: 'one edge each', input: two([[100, 100], [100, 300]], [[0, 1]], [[400, 100], [400, 300]], [[1, 0]]) },
  { name: 'edge across the line', input: { ...two([[100, 100]], [], [[400, 100]], []), edges: [{ u: 0, v: 1, w: 1 }] } },
];

/** If the answer is "isomorphic", the mapping must be a real isomorphism from G onto H. */
export function validate(graph, res) {
  if (![true, false, null].includes(res.isomorphic)) return 'isomorphic must be true, false or null (unknown)';
  if (res.isomorphic !== true) return null;
  const parts = split(graph);
  if (parts.error) return parts.error;
  const { g, h } = parts;
  const m = res.mapping ?? {};
  const local = g.ids.map((v) => h.ids.indexOf(m[v]));
  if (local.some((x) => x < 0) || new Set(local).size !== g.ids.length || g.ids.length !== h.ids.length) return 'mapping must match every vertex of G with a different vertex of H';
  for (let a = 0; a < g.ids.length; a++)
    for (let b = a + 1; b < g.ids.length; b++)
      if (g.adj[a][b] !== h.adj[local[a]][local[b]]) return `mapping breaks the pair ${label(graph, g.ids[a])}, ${label(graph, g.ids[b])}`;
  return null;
}

const truth = (graph) => {
  const r = degreeBacktracking.solve(graph);
  return r.error ? null : r.isomorphic;
};

export function check(graph, res) {
  const bad = validate(graph, res);
  if (bad) return { ok: false, text: bad };
  if (res.isomorphic === null) return { ok: true, text: 'Inconclusive' };
  const t = graph.nodes.length <= 40 ? truth(graph) : null;
  if (t !== null && t !== res.isomorphic) return { ok: false, text: 'Wrong answer' };
  return { ok: true, text: res.isomorphic ? 'Mapping checked' : t === null ? 'No (not cross-checked)' : 'No (confirmed by search)' };
}

/** Against an exact search. */
export function compare(graph, res, mod) {
  const t = truth(graph);
  if (t === null) return null;
  const want = t ? 'isomorphic' : 'not isomorphic';
  if (res.isomorphic === null) return { status: mod?.meta?.exact ? 'fail' : 'info', detail: `can't tell; the graphs are ${want}` };
  if (res.isomorphic !== t) return { status: 'fail', detail: `answered ${res.isomorphic ? 'isomorphic' : 'not isomorphic'} but they are ${want}` };
  return { status: 'pass', detail: want };
}

export function resultsNote(graph) {
  const parts = split(graph);
  if (parts.error) return parts.error;
  const { g, h } = parts;
  const seq = (p) => [...p.deg].sort((a, b) => b - a).join(' ');
  return `G: ${g.ids.length} vertices, ${g.m} edges, degrees ${seq(g) || '–'}. H: ${h.ids.length} vertices, ${h.m} edges, degrees ${seq(h) || '–'}.`;
}
