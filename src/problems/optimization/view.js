// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Problem-local view for the optimization page: the function shaded over
// its box (darker = lower), the true minima, and the path of points each
// method stood on. Nelder–Mead's triangle is drawn too.
import { h, s } from '../../lib/dom.js';
import { fnOf } from './functions.js';

const W = 600;
const H = 400;
const NX = 60;
const NY = 40;

function shading(F) {
  const [x0, x1, y0, y1] = F.box;
  const vals = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) vals.push(Math.log1p(Math.max(0, F.f(x0 + ((i + 0.5) / NX) * (x1 - x0), y1 - ((j + 0.5) / NY) * (y1 - y0)))));
  const max = Math.max(...vals) || 1;
  const cw = W / NX;
  const ch = H / NY;
  const rects = vals.map((v, k) => s('rect', { x: (k % NX) * cw, y: Math.floor(k / NX) * ch, width: cw + 0.5, height: ch + 0.5, style: `fill: var(--accent); opacity: ${(0.05 + 0.6 * (1 - v / max)).toFixed(3)}` }));
  return s('g', {}, rects);
}

export function createOptimizationView() {
  const el = h('div.number-view');
  const cache = new Map();
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const F = fnOf(input);
      const [x0, x1, y0, y1] = F.box;
      const sx = (x) => ((x - x0) / (x1 - x0)) * W;
      const sy = (y) => H - ((y - y0) / (y1 - y0)) * H;
      if (!cache.has(input.fn)) cache.set(input.fn, shading(F));
      const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' }), cache.get(input.fn)];
      for (const [mx, my] of F.minima) {
        const cx = sx(mx);
        const cy = sy(my);
        kids.push(s('path', { d: `M${cx - 6},${cy - 6}L${cx + 6},${cy + 6}M${cx - 6},${cy + 6}L${cx + 6},${cy - 6}`, class: 'shape shape-good' }));
      }
      const pts = (st.path ?? []).slice(0, st.upto ?? 0);
      if (pts.length > 1) kids.push(s('polyline', { points: pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' '), class: 'tour' }));
      for (const [x, y] of pts.length < 120 ? pts : []) kids.push(s('circle', { cx: sx(x), cy: sy(y), r: 2.5, class: 'mark-accent' }));
      if (st.simplex) kids.push(s('polygon', { points: st.simplex.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' '), class: 'shape shape-query' }));
      const start = [Number(input.x0) || 0, Number(input.y0) || 0];
      kids.push(s('circle', { cx: sx(start[0]), cy: sy(start[1]), r: 5, class: 'mark-done' }));
      if (st.point) kids.push(s('circle', { cx: sx(st.point[0]), cy: sy(st.point[1]), r: 6, class: 'mark-hot' }));
      kids.push(s('text', { x: 4, y: H - 4, class: 'bar-index', style: 'text-anchor: start' }, `(${x0}, ${y0})`));
      kids.push(s('text', { x: W - 4, y: 12, class: 'bar-index', style: 'text-anchor: end' }, `(${x1}, ${y1})`));
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': `${F.label}, shaded, with the path of the method` }, kids);
      const parts = [svg];
      if (st.point) parts.push(h('p.small.muted', `Now at (${st.point[0].toFixed(4)}, ${st.point[1].toFixed(4)}), f = ${F.f(st.point[0], st.point[1]).toPrecision(5)}. Grey dot: start. Green crosses: true minima.`));
      el.replaceChildren(...parts);
    },
  };
}
