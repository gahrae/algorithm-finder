// Input kind "grid": one or more matrices of numbers (or any form fields),
// drawn as tables. Good for linear algebra and for problems whose working is
// a table (dynamic programming).
// Problem options (index.js `options`):
//   fields      default: [{ key: 'matrix', label: 'Matrix (one row per line)', type: 'matrix' }]
//   generators, validate, hint
// Algorithms are called as solve(input) with a copy of the input.
//
// A trace step may contain:
//   grids: [{ title, cells: [[...]], rows?, cols?, marks?: { 'r,c': cls } }]
//          tables to draw (without it, each matrix field of the input is drawn)
// plus the shared extras: table, list, listTitle, output (see src/viz/extras.js).
import { h } from '../../lib/dom.js';
import { fieldsForm, baseAdapter } from './common.js';
import { genericResults } from '../results.js';
import { renderTable } from '../../viz/extras.js';

export function createGridView(o) {
  const el = h('div.grid-view');
  const matrices = (o.fields ?? [{ key: 'matrix', label: 'Matrix', type: 'matrix' }]).filter((f) => f.type === 'matrix');
  return {
    el,
    render(input, step = {}, { inputOnly = false } = {}) {
      const grids = !inputOnly && step.grids ? step.grids : matrices.map((f) => ({ title: f.label, cells: input[f.key] ?? [] }));
      el.replaceChildren(...grids.map((g) => renderTable(g)));
    },
  };
}

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  const fields = o.fields ?? [{ key: 'matrix', label: 'Matrix (one row per line)', type: 'matrix' }];
  return {
    ...baseAdapter(pm, { hint: 'Edit the numbers below; each line is a row.' }),
    createTools({ onChange, getInput }) {
      return fieldsForm({ fields, getInput, onChange, generators: o.generators ?? [], validate: o.validate });
    },
    createView: () => (pm.view ?? createGridView)(o),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
