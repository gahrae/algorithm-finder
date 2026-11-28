// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { rootedTree, toPixels, measure, offCentre, label } from './tree.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'level-slots', name: 'Next free slot on each level' };

export const pseudocode = [
  'next[d] ← 0 for every depth d',
  'visit the vertices in preorder (a parent before its children, children left to right):',
  '    x[v] ← next[depth(v)]; y[v] ← depth(v)',
  '    next[depth(v)] ← next[depth(v)] + 1',
  'scale the grid to fit the page',
];

/** Wetherell and Shannon's minimum-width layout: each level is filled from the left. O(n). */
export function solve(graph) {
  const tree = rootedTree(graph);
  if (tree.error) return { error: tree.error };
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const next = [];
  const xs = new Array(n).fill(0);
  const ys = tree.depth.slice();
  const placed = new Set();
  const show = () => {
    const px = toPixels(xs, ys);
    return { positions: graph.nodes.map((p, v) => (placed.has(v) ? px[v] : { x: p.x, y: p.y })), nodeClass: Object.fromEntries(graph.nodes.map((_, v) => [v, placed.has(v) ? 'done' : 'muted'])) };
  };
  trace.push({ line: 1, note: 'Every level starts with its first slot free.' });
  for (const v of tree.order) {
    const d = tree.depth[v];
    xs[v] = next[d] ?? 0;
    next[d] = xs[v] + 1;
    placed.add(v);
    trace.push({ line: 3, current: v, ...show(), vars: { depth: d, slot: xs[v] }, note: `${label(graph, v)} takes slot ${xs[v]} on level ${d}.` });
  }
  const positions = toPixels(xs, ys);
  const width = n ? Math.max(...xs) - Math.min(...xs) : 0;
  const summary = measure(graph, positions, { Width: width, 'Parents off-centre': offCentre(tree, xs) });
  return { positions, grid: xs, summary, trace: trace.finish({ line: 5, positions, note: `Width ${width} columns; ${summary['Parents off-centre']} parents are not centred over their children.` }) };
}
