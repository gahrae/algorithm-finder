// Input kind "number": a few parameters, such as n for "generate all
// permutations of n items", a number to factor, or a date.
// The input is { ...params }.
// Problem options (index.js `options`):
//   params      [{ key, label, type: 'number' | 'text' | 'numbers' | 'select', min?, max? }]
//   generators, validate, hint
// Algorithms are called as solve(input) with a copy of the input.
//
// A trace step may contain:
//   value: 'text'        shown large, e.g. the current permutation or result
//   caption: 'text'      shown under it
//   items: [{ text, cls? }]   a row of boxes, e.g. digits or a subset
// plus the shared extras: table, list, listTitle, output (see src/viz/extras.js).
import { h } from '../../lib/dom.js';
import { fieldsForm, baseAdapter } from './common.js';
import { genericResults } from '../results.js';

export function createNumberView() {
  const el = h('div.number-view');
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const parts = [st.value !== undefined ? h('div.number-value', String(st.value)) : h('div.number-value.muted', Object.values(input).join(', '))];
      if (st.items) parts.push(h('div.number-items', st.items.map((it) => h(`span.cell${it.cls ? `.mark-${it.cls}` : ''}`, String(it.text)))));
      if (st.caption) parts.push(h('p.small.muted', st.caption));
      el.replaceChildren(...parts); // never pass null: native replaceChildren prints "null"
    },
  };
}

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  return {
    ...baseAdapter(pm, { hint: 'Change the values below; the algorithms re-run as you type.' }),
    createTools({ onChange, getInput }) {
      return fieldsForm({ fields: o.params ?? [], getInput, onChange, generators: o.generators ?? [], validate: o.validate });
    },
    createView: () => (pm.view ?? createNumberView)(o),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
