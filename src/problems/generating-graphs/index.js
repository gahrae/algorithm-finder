// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The graph generation page's code: random graphs from a few parameters,
// with a seed so that every result can be reproduced from its link.
import * as gnp from './gnp.js';
import * as gnm from './gnm.js';
import * as pruferTree from './prufer-tree.js';
import * as pairingRegular from './pairing-regular.js';
import { MAX_N, components, degrees, edgeKey } from './graphs.js';
import { createGraphGenView } from './view.js';

export const algorithms = [gnp, gnm, pruferTree, pairingRegular];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['gnp', 'gnm'];
export const view = createGraphGenView;

export const options = {
  params: [
    { key: 'n', label: 'Vertices n', type: 'number', min: 0, max: MAX_N },
    { key: 'p', label: 'Edge probability p (G(n, p))', type: 'number', min: 0, max: 1 },
    { key: 'm', label: 'Edges m (G(n, m))', type: 'number', min: 0 },
    { key: 'd', label: 'Degree d (regular)', type: 'number', min: 0 },
    { key: 'seed', label: 'Seed', type: 'number', min: 0 },
  ],
  generators: [['New seed', () => ({ seed: 1 + Math.floor(Math.random() * 100000) })]],
  validate: (input) => (Number.isInteger(input.n) && Number.isInteger(input.m) && Number.isInteger(input.d) && Number.isInteger(input.seed) ? null : 'n, m, d and the seed must be whole numbers.'),
  hint: 'Each generator uses the parameters it needs: G(n, p) uses p, G(n, m) uses m, the regular graph uses d, the tree uses only n. The same seed always gives the same graph. The thick green line is the edge just added; a dashed red line is a rejected draw. Faded vertices have no edges yet.',
};

export const edgeCases = () => [
  { name: 'no vertices', input: { n: 0, p: 0.5, m: 0, d: 0, seed: 1 } },
  { name: 'one vertex', input: { n: 1, p: 0.5, m: 0, d: 0, seed: 1 } },
  { name: 'two vertices', input: { n: 2, p: 1, m: 1, d: 1, seed: 1 } },
  { name: 'p = 0', input: { n: 5, p: 0, m: 0, d: 2, seed: 1 } },
  { name: 'complete', input: { n: 5, p: 1, m: 10, d: 4, seed: 1 } },
];

/** A simple graph (no loops, no repeated edges) that keeps the generator's own promise. */
export function validate(input, res) {
  const { n, edges } = res;
  if (!Number.isInteger(n) || !Array.isArray(edges)) return 'no graph';
  const seen = new Set();
  for (const [u, v] of edges) {
    if (!Number.isInteger(u) || !Number.isInteger(v) || u < 0 || v < 0 || u >= n || v >= n) return `edge ${u}–${v} uses a vertex that does not exist`;
    if (u === v) return `loop at ${u}`;
    if (seen.has(edgeKey(u, v))) return `edge ${u}–${v} appears twice`;
    seen.add(edgeKey(u, v));
  }
  const pr = res.promise ?? {};
  if (pr.edges !== undefined && edges.length !== pr.edges) return `expected ${pr.edges} edges, got ${edges.length}`;
  if (pr.connected && n > 0 && components(n, edges) !== 1) return 'expected a connected graph';
  if (pr.degree !== undefined && degrees(n, edges).some((x) => x !== pr.degree)) return `expected every degree to be ${pr.degree}`;
  return null;
}

export function check(input, res) {
  const bad = validate(input, res);
  if (bad) return { ok: false, text: bad };
  const pr = res.promise ?? {};
  const text = pr.connected ? 'Simple, a tree' : pr.degree !== undefined ? `Simple, all degrees ${pr.degree}` : pr.edges !== undefined ? `Simple, exactly ${pr.edges} edge${pr.edges === 1 ? '' : 's'}` : 'Simple graph';
  return { ok: true, text };
}

export function resultsNote(input) {
  const n = Number(input.n);
  if (!(n > 1)) return null;
  const pairs = (n * (n - 1)) / 2;
  return `${n} vertices have ${pairs} possible edges. G(n, p) expects about ${Math.round(pairs * input.p * 10) / 10} of them; ln n / n = ${(Math.log(n) / n).toFixed(3)} is the threshold for G(n, p) to be connected.`;
}
