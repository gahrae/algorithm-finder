// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Problem-local view for the random number page: a bar chart of die faces
// and a scatter plot of each output against the next one.
import { h, s } from '../../lib/dom.js';
import { FACES } from './stats.js';

const W = 600;
const H = 240;

function histogram(counts, total) {
  const x0 = 30;
  const w = 250;
  const top = 24;
  const bottom = H - 24;
  const expected = total / FACES;
  const max = 1.15 * Math.max(1, expected * 1.6, ...counts);
  const y = (v) => bottom - ((bottom - top) * v) / max;
  const bw = w / FACES;
  const kids = [s('text', { x: x0, y: 14, class: 'bar-index', style: 'text-anchor: start' }, total ? `Die faces (dashed line: ${Math.round(expected)} expected each)` : 'Die faces')];
  counts.forEach((c, i) => {
    kids.push(s('rect', { x: x0 + i * bw + 4, y: y(c), width: bw - 8, height: Math.max(0, bottom - y(c)), class: 'bar' }));
    kids.push(s('text', { x: x0 + i * bw + bw / 2, y: bottom + 14, class: 'bar-index' }, String(i + 1)));
    kids.push(s('text', { x: x0 + i * bw + bw / 2, y: y(c) - 4, class: 'bar-value' }, String(c)));
  });
  if (total) {
    kids.push(s('line', { x1: x0, x2: x0 + w, y1: y(expected), y2: y(expected), class: 'shape shape-split' }));
  }
  kids.push(s('line', { x1: x0, x2: x0 + w, y1: bottom, y2: bottom, class: 'bar-axis' }));
  return kids;
}

function pairs(values, upto) {
  const x0 = 340;
  const size = H - 48;
  const top = 24;
  const kids = [
    s('text', { x: x0, y: 14, class: 'bar-index', style: 'text-anchor: start' }, 'Each output (across) against the next (up)'),
    s('rect', { x: x0, y: top, width: size, height: size, class: 'bin-outline' }),
  ];
  const n = Math.min(upto, values.length);
  const from = Math.max(1, n - 1500);
  for (let i = from; i < n; i++) {
    kids.push(s('circle', { cx: x0 + values[i - 1] * size, cy: top + size - values[i] * size, r: i === n - 1 ? 4 : 1.6, class: i === n - 1 ? 'mark-hot' : 'mark-accent' }));
  }
  return kids;
}

export function createRandomView() {
  const el = h('div.number-view');
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const counts = st.counts ?? new Array(FACES).fill(0);
      const total = counts.reduce((a, b) => a + b, 0);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': 'Die-face counts and pairs of consecutive outputs' }, [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' }), ...histogram(counts, total), ...pairs(st.values ?? [], st.upto ?? 0)]);
      const parts = [svg];
      if (st.value !== undefined) parts.push(h('div.number-value', String(st.value)));
      else parts.push(h('div.number-value.muted', `seed ${input.seed}, ${input.count} numbers`));
      if (st.items) parts.push(h('div.step-list', h('span.muted.small', 'Latest raw outputs (blue: odd): '), st.items.map((it) => h(`span.chip-item${it.cls ? `.mark-${it.cls}` : ''}`, String(it.text)))));
      if (st.caption) parts.push(h('p.small.muted', st.caption));
      el.replaceChildren(...parts);
    },
  };
}
