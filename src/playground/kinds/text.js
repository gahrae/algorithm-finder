// Input kind "text": one or more strings, drawn as rows of character cells.
// The input is an object of string (and other) fields, e.g. { text, pattern }.
// Problem options (index.js `options`):
//   fields      [{ key, label, type: 'text' | 'textarea' | 'number' | 'numbers', max? }]
//               (default: one text field called "text")
//   generators  [[label, () => input], ...]
//   validate    (input) => error message or null
//   hint
// Algorithms are called as solve(input) with a copy of the input.
//
// A trace step may contain:
//   rows: [{ label, text, offset?, marks?: { i: cls }, pointers?: { i: 'label' } }]
//         character rows; offset shifts a row right (e.g. a pattern under a text).
//         cls: hot, good, bad, done, muted, accent
//   (without rows, the view shows each text field of the input as a row)
// plus the shared extras: table, list, listTitle, output (see src/viz/extras.js).
import { h } from '../../lib/dom.js';
import { fieldsForm, baseAdapter } from './common.js';
import { genericResults } from '../results.js';

const MAX_CELLS = 120;

export function createTextView(o) {
  const el = h('div.text-view', { role: 'img', 'aria-label': 'Text' });
  const textFields = (o.fields ?? [{ key: 'text', label: 'Text', type: 'text' }]).filter((f) => f.type === 'text' || f.type === 'textarea');
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const rows = !inputOnly && step.rows ? step.rows : textFields.map((f) => ({ label: f.label, text: String(input[f.key] ?? '') }));
      const width = Math.min(MAX_CELLS, Math.max(1, ...rows.map((r) => (r.offset ?? 0) + String(r.text).length)));
      // Shrink cells so the whole text fits the panel where possible.
      const room = (el.clientWidth || 520) - 90;
      const cellW = Math.max(11, Math.min(22, Math.floor(room / width)));
      const parts = [
        h(
          'div.text-rows',
          { style: { '--cell-w': `${cellW}px` } },
          rows.map((r) => {
            const chars = [...String(r.text)];
            const off = r.offset ?? 0;
            const cells = [];
            for (let i = 0; i < off && i < MAX_CELLS; i++) cells.push(h('span.cell.cell-pad'));
            chars.slice(0, MAX_CELLS - off).forEach((ch, i) => {
              const mark = r.marks?.[i];
              cells.push(h(`span.cell${mark ? `.mark-${mark}` : ''}`, { title: `${i}` }, ch === ' ' ? '·' : ch, r.pointers?.[i] ? h('span.cell-pointer', r.pointers[i]) : null));
            });
            return h('div.text-row', h('span.text-label.small.muted', r.label ?? ''), h('span.cells', cells));
          }),
        ),
      ];
      if (rows.some((r) => (r.offset ?? 0) + String(r.text).length > MAX_CELLS)) parts.push(h('p.small.muted', `Showing the first ${MAX_CELLS} characters.`));
      el.replaceChildren(...parts);
    },
  };
}

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  const fields = o.fields ?? [{ key: 'text', label: 'Text', type: 'text' }];
  return {
    ...baseAdapter(pm, { hint: 'Edit the text below; the algorithms re-run as you type.' }),
    createTools({ onChange, getInput }) {
      return fieldsForm({ fields, getInput, onChange, generators: o.generators ?? [], validate: o.validate });
    },
    createView: () => (pm.view ?? createTextView)(o),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
