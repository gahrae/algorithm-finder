// Input kind "array": a list of numbers drawn as bars.
// The input is { values: number[], ...params }.
// Problem options (index.js `options`):
//   maxLength   most values allowed (default 64)
//   params      extra fields, e.g. [{ key: 'target', label: 'Find', type: 'number' }]
//   generators  [[label, () => input], ...] buttons that make a new input
//   hint
// Algorithms are called as solve(input) with a copy of the input.
//
// A trace step may contain (all optional; i, j = positions):
//   array: number[]          the values now (defaults to the input)
//   compare: [i, j]          being compared (orange)
//   swap: [i, j]             being swapped or moved (red)
//   highlight: [i...]        of interest (orange outline)
//   done: [i...]             in final position (green)
//   muted: [i...]            out of play (faded)
//   range: [lo, hi]          the part still being worked on (inclusive)
//   marks: { i: 'label' }    small label above a bar (e.g. "pivot", "min")
//   pointers: { name: i }    named arrows under the bars (e.g. lo, mid, hi)
//   aux: number[]            a second row, e.g. a merge buffer
// plus the shared extras: table, list, listTitle, output (see src/viz/extras.js).
import { h, s } from '../../lib/dom.js';
import { fieldsForm, baseAdapter } from './common.js';
import { genericResults } from '../results.js';

const W = 600;

function bars(values, step, { y0, height, labelValues }) {
  const n = values.length;
  const g = s('g');
  if (!n) return { g, bw: W, base: y0 + height };
  const max = Math.max(1, ...values.map((v) => Math.abs(v)));
  const hasNeg = values.some((v) => v < 0);
  const base = hasNeg ? y0 + height / 2 : y0 + height;
  const scale = (hasNeg ? height / 2 : height) / max;
  const bw = W / n;
  const set = (k) => new Set(step[k] ?? []);
  const compare = set('compare');
  const swap = set('swap');
  const hl = set('highlight');
  const done = set('done');
  const muted = set('muted');
  const [lo, hi] = step.range ?? [0, n - 1];
  for (let i = 0; i < n; i++) {
    const v = values[i];
    const hgt = Math.max(1, Math.abs(v) * scale);
    let cls = 'bar';
    if (i < lo || i > hi || muted.has(i)) cls += ' bar-muted';
    if (done.has(i)) cls += ' bar-done';
    if (hl.has(i)) cls += ' bar-hl';
    if (compare.has(i)) cls += ' bar-compare';
    if (swap.has(i)) cls += ' bar-swap';
    g.append(s('rect', { x: i * bw + bw * 0.1, y: v >= 0 ? base - hgt : base, width: bw * 0.8, height: hgt, class: cls }));
    if (labelValues && n <= 40) g.append(s('text', { x: i * bw + bw / 2, y: v >= 0 ? base - hgt - 4 : base + hgt + 12, class: 'bar-value' }, String(v)));
  }
  if (hasNeg) g.append(s('line', { x1: 0, x2: W, y1: base, y2: base, class: 'bar-axis' }));
  return { g, bw, base };
}

export function createArrayView() {
  const svg = s('svg', { viewBox: `0 0 ${W} 300`, class: 'viz', role: 'img' });
  return {
    el: svg,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const values = st.array ?? input.values ?? [];
      const hasAux = Array.isArray(st.aux);
      const top = 26;
      const mainH = hasAux ? 150 : 220;
      const { g, bw } = bars(values, st, { y0: top, height: mainH, labelValues: true });
      const kids = [s('rect', { x: 0, y: 0, width: W, height: 300, class: 'viz-bg' }), g];
      const n = values.length;
      const negLabels = values.some((v) => v < 0) ? 12 : 0; // room for value labels under negative bars
      if (n && n <= 40) for (let i = 0; i < n; i++) kids.push(s('text', { x: i * bw + bw / 2, y: top + mainH + 14 + negLabels, class: 'bar-index' }, String(i)));
      for (const [i, label] of Object.entries(st.marks ?? {})) kids.push(s('text', { x: Number(i) * bw + bw / 2, y: 12, class: 'bar-mark' }, label));
      const ptrs = Object.entries(st.pointers ?? {});
      ptrs.forEach(([name, i], k) => {
        if (i === undefined || i === null || i < 0 || i >= n) return;
        const x = i * bw + bw / 2;
        const y = top + mainH + 26 + negLabels + (k % 2) * 14;
        kids.push(s('text', { x, y, class: 'bar-pointer' }, `↑${name}`));
      });
      if (hasAux) {
        kids.push(s('text', { x: 4, y: 222, class: 'bar-index' }, 'aux'));
        kids.push(bars(st.aux.map((v) => v ?? 0), {}, { y0: 228, height: 60, labelValues: false }).g);
      }
      svg.replaceChildren(...kids);
    },
  };
}

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  const max = o.maxLength ?? 64;
  const fields = [{ key: 'values', label: 'Values', type: 'numbers', max }, ...(o.params ?? [])];
  return {
    ...baseAdapter(pm, { hint: 'Type numbers separated by commas, or use a button to make new ones.', check: (v) => Array.isArray(v.values) }),
    createTools({ onChange, getInput }) {
      return fieldsForm({ fields, getInput, onChange, generators: o.generators ?? [], validate: o.validate });
    },
    createView: () => (pm.view ?? createArrayView)(o),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
