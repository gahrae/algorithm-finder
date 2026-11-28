// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { rootedTree, toPixels, measure, offCentre, label } from './tree.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'tidy', name: 'Tidy drawing (Reingold–Tilford style)' };

export const pseudocode = [
  'visit the vertices bottom-up (children before their parent):',
  '    a leaf is a subtree of width 0 with its root at x = 0',
  '    place the children\'s subtrees left to right, each as a rigid unit:',
  '        push the next subtree right until, on every level they share, it is',
  '        at least 1 to the right of everything placed so far (compare contours)',
  '    put the parent halfway between its first and last child',
  'shift the whole drawing so it starts at x = 0, and scale it to the page',
];

/**
 * Bottom-up placement of subtrees as rigid units, packed by their contours,
 * with each parent centred over its children. Contours are kept as explicit
 * per-level arrays, so this costs O(n · height); Reingold and Tilford's
 * threads bring it to O(n).
 */
export function solve(graph) {
  const tree = rootedTree(graph);
  if (tree.error) return { error: tree.error };
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const rel = new Array(n).fill(0); // x relative to the parent, fixed when the parent is done
  const sub = []; // per vertex: { members: [vertices], left: [], right: [] } with root at 0
  const xs = new Array(n).fill(0);
  const ys = tree.depth.slice();
  const finished = new Set();
  let comparisons = 0;

  const absolute = (root) => {
    // x of every vertex of root's subtree, with root at 0
    const out = new Map([[root, 0]]);
    const stack = [root];
    while (stack.length) {
      const v = stack.pop();
      for (const c of tree.children[v]) {
        out.set(c, out.get(v) + rel[c]);
        stack.push(c);
      }
    }
    return out;
  };
  const snapshot = (v) => {
    const shown = new Map();
    let offset = 0;
    // draw every finished top-level subtree side by side, so partial work is visible
    for (const r of tree.order) if (finished.has(r) && (tree.parent[r] < 0 || !finished.has(tree.parent[r]))) {
      const ab = absolute(r);
      const lo = Math.min(...ab.values());
      const hi = Math.max(...ab.values());
      for (const [u, x] of ab) shown.set(u, x - lo + offset);
      offset += hi - lo + 2;
    }
    const gx = graph.nodes.map((_, u) => shown.get(u) ?? 0);
    const px = toPixels(gx, ys);
    return {
      positions: graph.nodes.map((p, u) => (shown.has(u) ? px[u] : { x: p.x, y: p.y })),
      nodeClass: Object.fromEntries(graph.nodes.map((_, u) => [u, shown.has(u) ? (u === v ? 'hot' : 'done') : 'muted'])),
    };
  };

  trace.push({ line: 1, note: 'Work up from the leaves.' });
  for (let i = tree.order.length - 1; i >= 0; i--) {
    const v = tree.order[i];
    const kids = tree.children[v];
    if (!kids.length) {
      sub[v] = { left: [0], right: [0] };
      finished.add(v);
      trace.push({ line: 2, current: v, ...snapshot(v), note: `${label(graph, v)} is a leaf.` });
      continue;
    }
    // Pack the children's subtrees left to right.
    const offs = [0];
    let accLeft = sub[kids[0]].left.slice();
    let accRight = sub[kids[0]].right.slice();
    for (let k = 1; k < kids.length; k++) {
      const s = sub[kids[k]];
      let off = -Infinity;
      for (let d = 0; d < Math.min(accRight.length, s.left.length); d++) {
        comparisons++;
        off = Math.max(off, accRight[d] - s.left[d] + 1);
      }
      offs.push(off);
      for (let d = 0; d < s.left.length; d++) {
        accLeft[d] = d < accLeft.length ? Math.min(accLeft[d], s.left[d] + off) : s.left[d] + off;
        accRight[d] = d < accRight.length ? Math.max(accRight[d], s.right[d] + off) : s.right[d] + off;
      }
    }
    const centre = (offs[0] + offs[offs.length - 1]) / 2;
    kids.forEach((c, k) => {
      rel[c] = offs[k] - centre;
    });
    sub[v] = { left: [0, ...accLeft.map((x) => x - centre)], right: [0, ...accRight.map((x) => x - centre)] };
    for (const c of kids) sub[c] = null; // no longer needed
    finished.add(v);
    trace.push({
      line: 6,
      current: v,
      ...snapshot(v),
      vars: { children: kids.length, 'subtree width': sub[v].right.reduce((a, b) => Math.max(a, b), 0) - sub[v].left.reduce((a, b) => Math.min(a, b), 0) },
      note: kids.length > 1 ? `Pack ${kids.map((c) => label(graph, c)).join(', ')} as close as their contours allow, then centre ${label(graph, v)} above them.` : `${label(graph, v)} goes straight above its only child.`,
    });
  }
  if (n) {
    const ab = absolute(0);
    const lo = Math.min(...ab.values());
    for (const [u, x] of ab) xs[u] = x - lo;
  }
  const positions = toPixels(xs, ys);
  const width = n ? Math.max(...xs) : 0;
  const summary = measure(graph, positions, { Width: width, 'Parents off-centre': offCentre(tree, xs), 'Contour comparisons': comparisons });
  return { positions, grid: xs, summary, trace: trace.finish({ line: 7, positions, note: `Width ${width} columns; every parent is centred over its children.` }) };
}
