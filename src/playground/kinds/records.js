// Input kind "records": a list of items with named columns, such as
// knapsack items (weight, value), jobs (start, end) or sets (lists of
// elements). Edited as comma-separated lines, one item per line.
// The input is { rows: [{ ...columns }], ...params }.
// Problem options (index.js `options`):
//   columns     [{ key, label, type: 'number' | 'text' | 'list' }]  ('list' = numbers separated by spaces)
//   params      extra fields, e.g. [{ key: 'capacity', label: 'Capacity', type: 'number' }]
//   maxRows     default 40
//   generators, validate, hint
// Algorithms are called as solve(input) with a copy of the input.
//
// A trace step may contain:
//   rowClass: { i: cls }       colour a row of the items table (hot, good, bad, done, muted, accent, chosen)
//   rowNote:  { i: 'text' }    extra column of notes per row
//   bins: [{ label, capacity, items: [{ label, size, cls? }] }]   stacked bars, e.g. bin packing
//   timeline: { lanes?: [labels], bars: [{ lane, start, end, label, cls? }] }   e.g. scheduling
//   hideTable: true            don't draw the items table
// plus the shared extras: table, list, listTitle, output (see src/viz/extras.js).
import { h, s } from '../../lib/dom.js';
import { fieldsForm, baseAdapter } from './common.js';
import { genericResults } from '../results.js';

function parseRows(columns, text) {
  const lines = String(text)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line, n) => {
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length !== columns.length) throw new Error(`Line ${n + 1}: expected ${columns.length} values (${columns.map((c) => c.label).join(', ')}).`);
    const row = {};
    columns.forEach((c, i) => {
      if (c.type === 'number') {
        const v = Number(parts[i]);
        if (parts[i] === '' || !Number.isFinite(v)) throw new Error(`Line ${n + 1}: ${c.label} must be a number.`);
        row[c.key] = v;
      } else if (c.type === 'list') {
        const v = parts[i].split(/\s+/).filter(Boolean).map(Number);
        if (v.some((x) => !Number.isFinite(x))) throw new Error(`Line ${n + 1}: ${c.label} must be numbers separated by spaces.`);
        row[c.key] = v;
      } else row[c.key] = parts[i];
    });
    return row;
  });
}

const formatRows = (columns) => (rows) => (rows ?? []).map((r) => columns.map((c) => (c.type === 'list' ? (r[c.key] ?? []).join(' ') : r[c.key])).join(', ')).join('\n');

function drawBins(bins) {
  const W = 600;
  const H = 220;
  const n = bins.length;
  const bw = Math.min(90, W / Math.max(1, n));
  const cap = Math.max(1, ...bins.map((b) => b.capacity ?? b.items.reduce((t, it) => t + it.size, 0)));
  const scale = (H - 40) / cap;
  const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' })];
  bins.forEach((b, i) => {
    const x = 10 + i * bw;
    const capH = (b.capacity ?? cap) * scale;
    kids.push(s('rect', { x, y: H - 20 - capH, width: bw - 12, height: capH, class: 'bin-outline' }));
    let y = H - 20;
    for (const it of b.items) {
      const hgt = it.size * scale;
      y -= hgt;
      kids.push(s('rect', { x: x + 2, y, width: bw - 16, height: Math.max(1, hgt - 1), class: `bin-item mark-${it.cls ?? 'accent'}` }));
      if (hgt > 12) kids.push(s('text', { x: x + (bw - 12) / 2, y: y + hgt / 2 + 4, class: 'bin-label' }, String(it.label ?? it.size)));
    }
    kids.push(s('text', { x: x + (bw - 12) / 2, y: H - 6, class: 'bar-index' }, b.label ?? `#${i + 1}`));
  });
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img' }, kids);
}

function drawTimeline(tl) {
  const W = 600;
  const lanes = tl.lanes ?? [...new Set(tl.bars.map((b) => b.lane))].sort((a, b) => a - b);
  const laneH = 26;
  const H = 30 + lanes.length * laneH;
  const end = Math.max(1, ...tl.bars.map((b) => b.end));
  const start = Math.min(0, ...tl.bars.map((b) => b.start));
  const sx = (t) => 70 + ((t - start) / (end - start)) * (W - 80);
  const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' })];
  lanes.forEach((lane, i) => kids.push(s('text', { x: 6, y: 20 + i * laneH + 14, class: 'bar-index' }, typeof lane === 'number' ? `#${lane + 1}` : String(lane))));
  for (const b of tl.bars) {
    const li = lanes.indexOf(b.lane);
    const x = sx(b.start);
    const w = Math.max(2, sx(b.end) - x);
    kids.push(s('rect', { x, y: 20 + li * laneH, width: w, height: laneH - 6, rx: 3, class: `bin-item mark-${b.cls ?? 'accent'}` }));
    if (w > 20) kids.push(s('text', { x: x + w / 2, y: 20 + li * laneH + 14, class: 'bin-label' }, String(b.label ?? '')));
  }
  for (let t = Math.ceil(start); t <= end; t += Math.max(1, Math.ceil((end - start) / 10))) kids.push(s('text', { x: sx(t), y: H - 2, class: 'bar-index' }, String(t)));
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img' }, kids);
}

export function createRecordsView(o) {
  const el = h('div.records-view');
  const columns = o.columns ?? [];
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const rows = input.rows ?? [];
      const parts = [];
      if (st.bins) parts.push(drawBins(st.bins));
      if (st.timeline) parts.push(drawTimeline(st.timeline));
      if (!st.hideTable) {
        const hasNote = st.rowNote && Object.keys(st.rowNote).length;
        parts.push(
          h(
            'table.step-table.records-table',
            h('thead', h('tr', h('th', '#'), columns.map((c) => h('th', c.label)), hasNote ? h('th', '') : null)),
            h(
              'tbody',
              rows.map((r, i) =>
                h(
                  'tr',
                  { class: st.rowClass?.[i] ? `mark-${st.rowClass[i]}` : null },
                  h('th', String(i + 1)),
                  columns.map((c) => h('td', c.type === 'list' ? `{${(r[c.key] ?? []).join(', ')}}` : String(r[c.key]))),
                  hasNote ? h('td.small', st.rowNote[i] ?? '') : null,
                ),
              ),
            ),
          ),
        );
      }
      el.replaceChildren(...parts);
    },
  };
}

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  const columns = o.columns ?? [];
  const max = o.maxRows ?? 40;
  const rowsField = {
    key: 'rows',
    label: `One per line: ${columns.map((c) => c.label).join(', ')}`,
    type: 'csv',
    rows: 6,
    format: formatRows(columns),
  };
  const fields = [rowsField, ...(o.params ?? [])];
  return {
    ...baseAdapter(pm, { hint: 'Edit the items below, one per line; the algorithms re-run as you type.', check: (v) => Array.isArray(v.rows) }),
    createTools({ onChange, getInput }) {
      // csv fields are parsed here, since they need the column definitions.
      const proxy = {
        get: () => getInput(),
      };
      const form = fieldsForm({
        fields: fields.map((f) => (f === rowsField ? { ...f, type: 'csv' } : f)),
        getInput: proxy.get,
        onChange,
        generators: o.generators ?? [],
        validate: (next) => {
          if (typeof next.rows === 'string') {
            next.rows = parseRows(columns, next.rows);
          }
          if (next.rows.length > max) return `At most ${max} items.`;
          return o.validate?.(next) ?? null;
        },
      });
      return form;
    },
    createView: () => (pm.view ?? createRecordsView)(o),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
