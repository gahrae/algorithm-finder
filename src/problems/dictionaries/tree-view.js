// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// A problem-local view for the data-structure pages: the records kind's view,
// with a drawing of a tree (or a forest) above it when a trace step has one.
//
// A trace step may contain, as well as everything the records kind draws:
//   tree: { nodes: { [id]: { label, left?, right?, children?, cls? } }, roots: [id], title? }
//         left/right for binary trees (laid out in key order), children for
//         general trees. cls: hot, good, bad, done, muted, accent.
//   slots: { title?, cells: [text], marks?: { i: cls } }   a row of numbered array slots
import { h, s } from '../../lib/dom.js';
import { createRecordsView } from '../../playground/kinds/records.js';

const MAX_W = 600;

/** x = order of the node in an in-order walk (binary) or among the leaves (general). */
function layout(tree) {
  const pos = new Map();
  let col = 0;
  let maxDepth = 0;
  const seen = new Set();
  const place = (id, depth) => {
    const n = tree.nodes[id];
    if (!n || seen.has(id)) return null;
    seen.add(id);
    maxDepth = Math.max(maxDepth, depth);
    if (n.children) {
      const xs = n.children.map((c) => place(c, depth + 1)).filter((x) => x !== null);
      const x = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : col++;
      pos.set(id, { x, depth });
      return x;
    }
    place(n.left, depth + 1);
    const x = col++;
    pos.set(id, { x, depth });
    place(n.right, depth + 1);
    return x;
  };
  for (const r of tree.roots ?? []) {
    place(r, 0);
    col += 0.6; // a gap between the trees of a forest
  }
  return { pos, cols: Math.max(1, col), depth: maxDepth };
}

export function drawTree(tree) {
  const { pos, cols, depth } = layout(tree);
  // Narrow trees get a narrow drawing, shown no larger than life so labels stay readable.
  const W = Math.min(MAX_W, Math.max(200, 56 * cols + 40));
  const levels = depth + 1;
  const rowH = Math.max(18, Math.min(52, 300 / levels));
  const H = 30 + levels * rowH;
  const dx = (W - 40) / cols;
  const r = Math.max(5, Math.min(14, dx / 2.4, rowH / 2.6));
  const X = (x) => 20 + dx * (x + 0.5);
  const Y = (d) => 22 + d * rowH;
  const edges = [];
  const nodes = [];
  for (const [id, p] of pos) {
    const n = tree.nodes[id];
    const kids = n.children ?? [n.left, n.right].filter((k) => k !== undefined && k !== null);
    for (const k of kids) {
      const q = pos.get(k);
      if (!q) continue;
      const hot = ['hot', 'good', 'bad', 'accent'].includes(tree.nodes[k]?.cls);
      edges.push(s('line', { x1: X(p.x), y1: Y(p.depth), x2: X(q.x), y2: Y(q.depth), class: `edge ${hot ? 'edge-tree' : 'edge-base'}` }));
    }
    nodes.push(
      s(
        'g',
        { class: `node${n.cls ? ` node-${n.cls}` : ''}` },
        s('circle', { cx: X(p.x), cy: Y(p.depth), r }),
        r >= 8 ? s('text', { x: X(p.x), y: Y(p.depth) + 4, class: 'node-label', style: r < 12 ? 'font-size:9px' : null }, String(n.label)) : null,
        r < 8 ? s('text', { x: X(p.x), y: Y(p.depth) - r - 2, class: 'node-dist' }, String(n.label)) : null,
      ),
    );
  }
  const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' }), ...edges, ...nodes];
  if (tree.title) kids.push(s('text', { x: 8, y: H - 8, class: 'node-dist', style: 'text-anchor:start' }, tree.title));
  if (!pos.size) kids.push(s('text', { x: W / 2, y: H / 2, class: 'node-dist' }, 'empty'));
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': tree.title ?? 'Tree', style: `max-width:${W}px` }, kids);
}

export function drawSlots(slots) {
  const marks = slots.marks ?? {};
  const PER = 16; // wrap long arrays onto several rows
  const rows = [];
  for (let start = 0; start < slots.cells.length; start += PER) {
    const idx = slots.cells.slice(start, start + PER).map((_, j) => start + j);
    rows.push(h('tr.slot-index', idx.map((i) => h('th', String(i)))));
    rows.push(h('tr', idx.map((i) => h('td', { class: marks[i] ? `mark-${marks[i]}` : null }, slots.cells[i] === null || slots.cells[i] === undefined ? '' : String(slots.cells[i])))));
  }
  return h('div.step-table-wrap', slots.title ? h('div.small.muted', slots.title) : null, h('table.step-table', h('tbody', rows)));
}

/** The records view plus a tree or a row of slots on top. */
export function createTreeRecordsView(o) {
  const rec = createRecordsView(o);
  const top = h('div.ds-structure');
  const el = h('div.ds-view', top, rec.el);
  return {
    el,
    render(input, step = {}, opts = {}) {
      rec.render(input, step, opts);
      const parts = [];
      if (!opts.inputOnly && step.tree) parts.push(drawTree(step.tree));
      if (!opts.inputOnly && step.slots) parts.push(drawSlots(step.slots));
      top.replaceChildren(...parts);
    },
  };
}
