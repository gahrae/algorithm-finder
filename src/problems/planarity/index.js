// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The planarity problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as eulerBound from './euler-bound.js';
import * as rotationSearch from './rotation-search.js';
import * as dmp from './dmp.js';
import { simple, checkFaces } from './common.js';

export const algorithms = [eulerBound, rotationSearch, dmp];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['euler-bound', 'dmp'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Edges count as two-way; loops and repeated edges are ignored. Green edges are drawn so far, blue is the face being used and orange the piece being added. A planar answer ends with each face in its own colour (an edge shared by two faces shows one of them).',
};

const P = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'no vertices', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [P(300, 200, 'A')], edges: [], directed: false } },
  { name: 'one edge', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }], directed: false } },
  { name: 'loop and repeated edge', input: { nodes: [P(200, 200, 'A'), P(400, 200, 'B'), P(300, 300, 'C')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }, { u: 1, v: 2, w: 1 }], directed: false } },
  { name: 'two separate triangles', input: { nodes: [P(100, 100, 'A'), P(200, 100, 'B'), P(150, 200, 'C'), P(400, 100, 'D'), P(500, 100, 'E'), P(450, 200, 'F')], edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]].map(([u, v]) => ({ u, v, w: 1 })), directed: false } },
];

/**
 * "Planar" must come with faces that really are a plane embedding (checked
 * edge by edge and with Euler's formula). "Not planar" from the edge count
 * must break one of its bounds; from an exact method it is compared with the
 * exhaustive search when that is small enough.
 */
export function validate(g, res) {
  const G = simple(g);
  const v = G.n;
  const e = G.edges.length;
  if (res.planar === true) {
    if (!res.faces) return v < 3 ? null : 'a planar answer must give its faces';
    return checkFaces(g, res.faces);
  }
  if (res.planar === null) return null;
  if (res.planar !== false) return 'answer must be true, false or null';
  if (v < 5) return `${v} vertices: every such graph is planar`;
  if (!res.faces && res.summary?.Answer === 'Not planar' && e <= 3 * v - 6) {
    const triangleFree = !G.edges.some(([a, b]) => [...G.adj[a]].some((c) => c !== b && G.adj[b].has(c)));
    if (triangleFree && e > 2 * v - 4) return null;
    // An exact method said no: confirm by exhaustive search where feasible.
    return confirmNonPlanar(g);
  }
  return null;
}

let confirming = false;
function confirmNonPlanar(g) {
  if (confirming) return null;
  confirming = true;
  try {
    const ref = rotationSearch.solve(g);
    if (ref.error) return null;
    return ref.planar ? 'reported not planar, but the exhaustive search finds a plane embedding' : null;
  } finally {
    confirming = false;
  }
}

export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Wrong' };
  if (res.planar === null) return { ok: true, text: 'Inconclusive' };
  return { ok: true, text: res.planar ? 'Faces check out' : 'Confirmed' };
}

export function resultsNote(g) {
  const G = simple(g);
  const v = G.n;
  return `${v} vertices, ${G.edges.length} edges${v >= 3 ? ` (a planar graph with ${v} vertices has at most 3v − 6 = ${3 * v - 6})` : ''}.`;
}
