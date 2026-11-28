// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The graph drawing problem's code: algorithms (display order), input kind,
// example inputs and checks. Each algorithm returns new vertex positions,
// which the problem's own view draws (see view.js).
import * as circular from './circular.js';
import * as spring from './spring.js';
import * as fruchtermanReingold from './fruchterman-reingold.js';
import { crossings, lengthSpread } from './geometry.js';
import { createLayoutView } from './view.js';

export const algorithms = [circular, spring, fruchtermanReingold];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['circular', 'fruchterman-reingold'];
export const view = createLayoutView;
export const options = {
  weighted: false,
  directed: false,
  hint: 'Each panel shows the drawing its algorithm produces. To change the graph, pick a mode and click; while you drag, the panels show your own drawing, which the force-directed methods start from.',
};

const P = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'no vertices', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [P(300, 200, 'A')], edges: [], directed: false } },
  { name: 'two vertices on top of each other', input: { nodes: [P(300, 200, 'A'), P(300, 200, 'B')], edges: [{ u: 0, v: 1, w: 1 }], directed: false } },
  { name: 'no edges', input: { nodes: [P(100, 100, 'A'), P(200, 300, 'B'), P(500, 200, 'C')], edges: [], directed: false } },
  { name: 'self-loop and parallel edges', input: { nodes: [P(100, 100, 'A'), P(400, 300, 'B')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }], directed: false } },
];

/** A drawing is valid if every vertex has a finite position inside the drawing area. */
export function validate(g, res) {
  const pos = res.positions;
  if (!Array.isArray(pos) || pos.length !== g.nodes.length) return 'one position per vertex expected';
  for (const [i, p] of pos.entries()) {
    if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return `vertex ${i} has no position`;
    if (p.x < 0 || p.x > 600 || p.y < 0 || p.y > 400) return `vertex ${i} is outside the drawing area`;
  }
  return null;
}

export function check(g, res) {
  return validate(g, res) ? { ok: false, text: 'Invalid drawing' } : { ok: true, text: 'Fits the area' };
}

export function resultsNote(g) {
  const pos = g.nodes;
  return `${g.nodes.length} vertices, ${g.edges.length} edges. The drawing you started from has ${crossings(g, pos)} crossings and an edge length spread of ${lengthSpread(g, pos)}%. Spread is the standard deviation of edge lengths over their mean: 0% means all edges are the same length.`;
}
