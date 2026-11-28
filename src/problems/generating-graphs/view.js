// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Problem-local drawing for generated graphs: vertices on a circle, edges
// as straight lines. A step may carry { n, edges: [[u, v]], hot: [u, v],
// rejected: [u, v] }; without a step it shows the empty vertex set.
import { h, s } from '../../lib/dom.js';
import { readParams } from './graphs.js';

const W = 600;
const H = 400;

export function createGraphGenView() {
  const el = h('div.graph-gen-view');
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const n = Number.isInteger(st.n) ? st.n : readParams(input).n;
      const R = Math.min(170, 30 + n * 6);
      const pos = Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / Math.max(1, n) - Math.PI / 2;
        return [W / 2 + R * Math.cos(a), H / 2 + R * Math.sin(a)];
      });
      const r = n > 30 ? 5 : n > 16 ? 8 : 11;
      const line = ([u, v], cls) => (pos[u] && pos[v] ? s('line', { x1: pos[u][0], y1: pos[u][1], x2: pos[v][0], y2: pos[v][1], class: cls }) : null);
      const deg = new Array(n).fill(0);
      for (const [u, v] of st.edges ?? []) {
        deg[u]++;
        deg[v]++;
      }
      const hot = new Set(st.hot ?? []);
      const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' })];
      for (const e of st.edges ?? []) kids.push(line(e, 'edge'));
      if (st.hot) kids.push(line(st.hot, 'edge edge-path'));
      if (st.rejected) kids.push(line(st.rejected, 'edge edge-hot edge-selected'));
      pos.forEach(([x, y], i) => {
        const cls = hot.has(i) ? 'node node-good' : st.edges && deg[i] === 0 ? 'node node-muted' : 'node';
        kids.push(s('g', { class: cls }, s('circle', { cx: x, cy: y, r }), n <= 30 ? s('text', { x, y: y + 4, class: 'node-label' }, String(i)) : null));
      });
      if (!n) kids.push(s('text', { x: W / 2, y: H / 2, class: 'node-label' }, 'No vertices'));
      const parts = [s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': `Graph with ${n} vertices and ${(st.edges ?? []).length} edges` }, kids)];
      el.replaceChildren(...parts); // never pass null or an array to replaceChildren
    },
  };
}
