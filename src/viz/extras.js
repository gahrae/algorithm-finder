// Things any trace step can show under its drawing, whatever the input kind:
//   table:  { title?, rows: [...labels]?, cols: [...labels]?, cells: [[...]], marks?: { 'r,c': cls } }
//   list:   [{ text, cls? }] or ['text', ...]   (chips, e.g. a stack or a queue)
//   output: 'text'                               (monospace, e.g. generated output)
// Mark classes: hot (being looked at), good, bad, done, muted, accent.
import { h } from '../lib/dom.js';

const show = (v) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : v === null || v === undefined ? '' : String(v));

export function renderExtras(step) {
  const parts = [];
  if (step.table) parts.push(renderTable(step.table));
  if (step.list) {
    parts.push(
      h(
        'div.step-list',
        step.listTitle ? h('span.muted.small', `${step.listTitle}: `) : null,
        step.list.length ? step.list.map((x) => (typeof x === 'object' ? h(`span.chip-item.mark-${x.cls ?? 'none'}`, show(x.text)) : h('span.chip-item', show(x)))) : h('span.muted.small', 'empty'),
      ),
    );
  }
  if (step.output !== undefined) parts.push(h('pre.step-output', show(step.output)));
  return parts.length ? h('div.step-extras', parts) : null;
}

export function renderTable(t) {
  const marks = t.marks ?? {};
  const MAX = 40;
  const cells = t.cells.slice(0, MAX).map((r) => r.slice(0, MAX));
  return h(
    'div.step-table-wrap',
    t.title ? h('div.small.muted', t.title) : null,
    h(
      'table.step-table',
      t.cols ? h('thead', h('tr', t.rows ? h('th') : null, t.cols.slice(0, MAX).map((c) => h('th', show(c))))) : null,
      h(
        'tbody',
        cells.map((row, r) =>
          h(
            'tr',
            t.rows ? h('th', show(t.rows[r])) : null,
            row.map((v, c) => h('td', { class: marks[`${r},${c}`] ? `mark-${marks[`${r},${c}`]}` : null }, show(v))),
          ),
        ),
      ),
    ),
    t.cells.length > MAX || (t.cells[0]?.length ?? 0) > MAX ? h('div.small.muted', `Showing the first ${MAX} rows and columns.`) : null,
  );
}
