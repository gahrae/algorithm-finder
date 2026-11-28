// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The graph partition problem's code: algorithms (display order), input
// kind, example inputs and checks. This page solves minimum bisection: two
// halves whose sizes differ by at most one, with as few edges between them
// as possible.
import * as bruteForce from './brute-force.js';
import * as kernighanLin from './kernighan-lin.js';
import * as spectral from './spectral.js';
import { cutSize } from './partition.js';
import { simpleEdges } from '../vertex-cover/graph-sets.js';

export const algorithms = [bruteForce, kernighanLin, spectral];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['brute-force', 'kernighan-lin'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices. The two colours are the two halves; red edges are cut. Edges are read as undirected.',
};

const tiny = (pts, pairs) => ({ nodes: pts.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0.1 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'two vertices, one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'triangle (odd n)', input: tiny([[300, 80], [180, 300], [420, 300]], [[0, 1], [1, 2], [2, 0]]) },
  { name: 'five vertices, no edges', input: tiny([[100, 100], [300, 100], [500, 100], [200, 300], [400, 300]], []) },
  { name: 'self-loop and repeated edge', input: tiny([[200, 200], [400, 200], [300, 320]], [[0, 0], [0, 1], [1, 0], [1, 2]]) },
];

/** null if the two sides are balanced and the reported cut is right. */
export function validate(g, res) {
  const n = g.nodes.length;
  const s = res.side;
  if (!Array.isArray(s) || s.length !== n || s.some((x) => x !== 0 && x !== 1)) return 'side must give 0 or 1 for every vertex';
  const ones = s.filter((x) => x === 1).length;
  if (Math.abs(n - 2 * ones) > 1) return `sides have ${n - ones} and ${ones} vertices; they may differ by at most one`;
  const c = cutSize(g, s);
  if (c !== res.cut) return `reported ${res.cut} edges cut but the split cuts ${c}`;
  return null;
}

const optimumCache = new WeakMap();
/** Fewest edges any balanced split cuts, or null when too big to check. */
export function optimum(g) {
  if (g.nodes.length > bruteForce.meta.maxN) return null;
  if (!optimumCache.has(g)) optimumCache.set(g, bruteForce.solve(g).cut);
  return optimumCache.get(g);
}

/** Results-table column: the gap to the best balanced split. */
export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Not a balanced split' };
  const opt = optimum(g);
  if (opt === null) return { ok: true, text: 'Balanced (optimum not computed)' };
  if (res.cut === opt) return { ok: true, text: 'Optimal' };
  return { ok: false, text: `${res.cut - opt} more cut edge${res.cut - opt === 1 ? '' : 's'} than the optimum (${opt})` };
}

export function compare(g, res, mod) {
  const opt = optimum(g);
  if (opt === null) return null;
  const gap = res.cut - opt;
  if (mod?.meta?.exact && gap > 0) return { status: 'fail', detail: `cut ${res.cut}, optimum ${opt}, but meta.exact is true` };
  return { status: 'pass', detail: gap ? `cut ${res.cut}, ${gap} above the optimum ${opt}` : `cut ${res.cut}, optimal` };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  const opt = optimum(g);
  return `${n} vertices, ${simpleEdges(g).length} edges, halves of ${Math.floor(n / 2)} and ${Math.ceil(n / 2)}. ${opt === null ? `The optimum is only computed up to ${bruteForce.meta.maxN} vertices.` : `Fewest edges any balanced split can cut: ${opt} (brute force).`}`;
}
