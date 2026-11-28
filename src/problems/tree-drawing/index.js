// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The tree drawing problem's code: algorithms (display order), input kind,
// example inputs and checks. The input graph must be a tree; it is rooted at
// its first vertex. Algorithms return new positions, drawn by the graph
// drawing page's layout view.
import * as levelSlots from './level-slots.js';
import * as tidy from './tidy.js';
import * as radial from './radial.js';
import { rootedTree } from './tree.js';
import { createLayoutView } from '../graph-drawing/view.js';

export const algorithms = [levelSlots, tidy, radial];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['level-slots', 'tidy'];
export const view = createLayoutView;
export const options = {
  weighted: false,
  directed: false,
  hint: 'The graph must be a tree; it is rooted at its first vertex (A), and children are ordered by when they were added. Each panel shows the drawing its algorithm produces; while you edit, the panels show your own drawing.',
};

const P = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'no vertices', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [P(300, 200, 'A')], edges: [], directed: false } },
  { name: 'two vertices', input: { nodes: [P(300, 100, 'A'), P(300, 300, 'B')], edges: [{ u: 1, v: 0, w: 1 }], directed: false } },
  { name: 'a path', input: { nodes: [P(100, 100, 'A'), P(200, 200, 'B'), P(300, 300, 'C')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }], directed: false } },
  { name: 'not a tree (cycle)', input: { nodes: [P(100, 100, 'A'), P(200, 200, 'B'), P(300, 100, 'C')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 }], directed: false } },
  { name: 'not connected', input: { nodes: [P(100, 100, 'A'), P(200, 200, 'B'), P(300, 100, 'C'), P(400, 200, 'D')], edges: [{ u: 0, v: 1, w: 1 }, { u: 2, v: 3, w: 1 }, { u: 2, v: 3, w: 1 }], directed: false } },
];

/**
 * A valid drawing gives every vertex its own position inside the area.
 * Crossings are reported in the results table rather than treated as
 * errors, because radial drawings can have them.
 */
export function validate(g, res) {
  const tree = rootedTree(g);
  if (tree.error) return 'the input is not a tree, so the algorithm should have refused it';
  const pos = res.positions;
  if (!Array.isArray(pos) || pos.length !== g.nodes.length) return 'one position per vertex expected';
  for (const [i, p] of pos.entries()) {
    if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return `vertex ${i} has no position`;
    if (p.x < 0 || p.x > 600 || p.y < 0 || p.y > 400) return `vertex ${i} is outside the drawing area`;
  }
  if (pos.length > 1 && res.summary?.['Closest pair (px)'] === 0) return 'two vertices are drawn on the same spot';
  return null;
}

export function check(g, res) {
  const bad = validate(g, res);
  if (bad) return { ok: false, text: 'Invalid drawing' };
  const c = res.summary?.Crossings ?? 0;
  return c ? { ok: false, text: `${c} crossing${c === 1 ? '' : 's'}` } : { ok: true, text: 'No crossings' };
}

export function resultsNote(g) {
  const t = rootedTree(g);
  if (t.error) return t.error;
  return `${g.nodes.length} vertices, ${g.nodes.length ? Math.max(...t.depth) + 1 : 0} levels. Width is in columns of the grid before scaling. Vertices are drawn 28 pixels across, so a closest pair under 28 pixels overlaps.`;
}
