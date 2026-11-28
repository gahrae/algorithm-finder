// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Hamiltonian cycle problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as backtracking from './backtracking.js';
import * as heldKarp from './held-karp.js';
import * as warnsdorff from './warnsdorff.js';
import { neighbours, simpleEdges } from '../vertex-cover/graph-sets.js';

export const algorithms = [backtracking, heldKarp, warnsdorff];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['backtracking', 'warnsdorff'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices. Green edges are the path or cycle so far; #1, #2, ... give the visiting order. Edges are read as undirected.',
};

const tiny = (pts, pairs) => ({ nodes: pts.map(([x, y], i) => ({ x, y, label: String.fromCharCode(65 + i) })), edges: pairs.map(([u, v]) => ({ u, v, w: 1 })), directed: false, scale: 0.1 });

export const edgeCases = () => [
  { name: 'empty graph', input: tiny([], []) },
  { name: 'one vertex', input: tiny([[300, 200]], []) },
  { name: 'two vertices, one edge', input: tiny([[200, 200], [400, 200]], [[0, 1]]) },
  { name: 'triangle', input: tiny([[300, 80], [180, 300], [420, 300]], [[0, 1], [1, 2], [2, 0]]) },
  { name: 'path of four', input: tiny([[100, 200], [230, 200], [360, 200], [490, 200]], [[0, 1], [1, 2], [2, 3]]) },
  { name: 'four vertices, no edges', input: tiny([[100, 100], [500, 100], [500, 300], [100, 300]], []) },
  { name: 'self-loop and repeated edge', input: tiny([[300, 80], [180, 300], [420, 300]], [[0, 0], [0, 1], [1, 0], [1, 2], [2, 0]]) },
];

/** null if the answer is a real Hamiltonian cycle, or an honest "none found". */
export function validate(g, res) {
  if (typeof res.found !== 'boolean' || !Array.isArray(res.cycle)) return 'answer must have found (true or false) and cycle';
  if (!res.found) return res.cycle.length ? 'cycle listed but found is false' : null;
  const n = g.nodes.length;
  const c = res.cycle;
  if (c.length !== n || new Set(c).size !== n || c.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return 'cycle must list every vertex exactly once';
  const nb = neighbours(g);
  for (let i = 0; i < n; i++) if (!nb[c[i]].has(c[(i + 1) % n])) return `${g.nodes[c[i]].label} and ${g.nodes[c[(i + 1) % n]].label} are next to each other in the cycle but not joined`;
  return null;
}

const truthCache = new WeakMap();
/** Whether a Hamiltonian cycle exists, from an exact method, or null if too large. */
export function exists(g) {
  if (!truthCache.has(g)) {
    let r = g.nodes.length <= heldKarp.meta.maxN ? heldKarp.solve(g) : backtracking.solve(g);
    truthCache.set(g, r.error ? null : r.found);
  }
  return truthCache.get(g);
}

/** Results-table column: right or wrong about whether a cycle exists. */
export function check(g, res) {
  if (validate(g, res)) return { ok: false, text: 'Invalid cycle' };
  if (res.found) return { ok: true, text: 'Valid cycle' };
  const truth = exists(g);
  if (truth === null) return { ok: true, text: 'None found (not checked)' };
  return truth ? { ok: false, text: 'Missed: a cycle exists' } : { ok: true, text: 'Correct: no cycle exists' };
}

export function compare(g, res, mod) {
  const truth = exists(g);
  if (truth === null) return null;
  if (res.found === truth) return { status: 'pass', detail: truth ? 'found a cycle' : 'correctly found none' };
  if (mod?.meta?.exact) return { status: 'fail', detail: `says ${res.found ? 'a cycle exists' : 'none exists'}, but meta.exact is true and the exact answer differs` };
  return { status: 'pass', detail: 'missed an existing cycle (allowed for a heuristic)' };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  const truth = exists(g);
  const answer = truth === null ? 'Too large to check exactly here.' : truth ? 'A Hamiltonian cycle exists.' : 'No Hamiltonian cycle exists.';
  return `${n} vertices, ${simpleEdges(g).length} edges. ${answer}`;
}
