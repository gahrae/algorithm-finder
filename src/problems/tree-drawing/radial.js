// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { rootedTree, measure, label } from './tree.js';
import * as tidy from './tidy.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'radial', name: 'Radial drawing' };

export const pseudocode = [
  'draw the tree tidily in rows first (x = column, y = level)',
  'for each vertex v:',
  '    angle ← 2π × column(v) / (number of columns)',
  '    radius ← level(v) × ring spacing',
  '    put v at that angle and radius around the root',
];

/** A level drawing bent into concentric circles: levels become rings round the root. */
export function solve(graph) {
  const tree = rootedTree(graph);
  if (tree.error) return { error: tree.error };
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const base = tidy.solve(graph);
  const xs = base.grid;
  const cols = n ? Math.max(...xs) + 1 : 1;
  const maxDepth = n ? Math.max(...tree.depth) : 0;
  const ring = maxDepth ? 170 / maxDepth : 0;
  const pos = base.positions.map((p) => ({ ...p }));
  trace.push({ line: 1, positions: base.positions, note: `The tidy drawing has ${cols} column${cols === 1 ? '' : 's'} and ${maxDepth + 1} level${maxDepth ? 's' : ''}.` });
  for (const v of tree.order) {
    const a = (2 * Math.PI * xs[v]) / cols - Math.PI / 2;
    const r = tree.depth[v] * ring;
    pos[v] = { x: Math.round((300 + r * Math.cos(a)) * 10) / 10, y: Math.round((200 + r * Math.sin(a)) * 10) / 10 };
    trace.push({ line: 5, current: v, positions: pos.map((p) => ({ ...p })), vars: { column: xs[v], level: tree.depth[v] }, note: `${label(graph, v)}: column ${xs[v]} becomes ${Math.round((360 * xs[v]) / cols)}°, level ${tree.depth[v]} becomes radius ${Math.round(r)}.` });
  }
  const summary = measure(graph, pos);
  return { positions: pos, summary, trace: trace.finish({ line: 5, positions: pos, note: `${summary.Crossings} crossings; the closest two vertices are ${summary['Closest pair (px)']} pixels apart.` }) };
}
