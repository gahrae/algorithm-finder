// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The set data structures problem's code, for the common case of disjoint
// sets that are merged over time (union-find). The input is a number of
// elements 0..n−1 and a list of union and find operations.
import * as quickFind from './quick-find.js';
import * as quickUnion from './quick-union.js';
import * as weightedQuickUnion from './weighted-quick-union.js';
import * as pathCompression from './path-compression.js';
import { parseOp, expectedAnswers, rowsOf, sizeOf } from './common.js';
import { createTreeRecordsView } from '../dictionaries/tree-view.js';
import { mulberry32 } from '../../lib/rng.js';

export const algorithms = [quickFind, quickUnion, weightedQuickUnion, pathCompression];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['quick-union', 'weighted-quick-union'];

let seed = 1;
export const options = {
  columns: [{ key: 'op', label: 'Operation', type: 'text' }],
  params: [{ key: 'n', label: 'Elements (0 to n − 1)', type: 'number', min: 1, max: 64 }],
  maxRows: 60,
  hint: 'One operation per line: union 3 7 merges the sets holding 3 and 7; find 3 7 asks whether they are in the same set. Elements are numbered 0 to n − 1.',
  validate: (input) => {
    const n = sizeOf(input);
    const bad = input.rows.findIndex((r) => {
      const o = parseOp(r.op);
      return !o || o.p >= n || o.q >= n;
    });
    return bad >= 0 ? `Line ${bad + 1}: write union or find followed by two elements between 0 and ${n - 1}.` : null;
  },
  generators: [
    [
      'Random',
      () => {
        const r = mulberry32(seed++ * 19);
        return { n: 20, rows: rowsOf(Array.from({ length: 30 }, () => `${r() < 0.4 ? 'find' : 'union'} ${Math.floor(r() * 20)} ${Math.floor(r() * 20)}`)) };
      },
    ],
  ],
};

export const view = createTreeRecordsView;

export const edgeCases = () => [
  { name: 'no operations', input: { n: 5, rows: [] } },
  { name: 'no elements', input: { n: 0, rows: rowsOf(['union 0 1']) } },
  { name: 'one element', input: { n: 1, rows: rowsOf(['find 0 0', 'union 0 0']) } },
  { name: 'union twice', input: { n: 3, rows: rowsOf(['union 0 1', 'union 1 0', 'find 0 1', 'find 0 2']) } },
  { name: 'a line that is not an operation', input: { n: 3, rows: rowsOf(['hello', 'union 0 9', 'union 0 2', 'find 2 0']) } },
];

/** Every row's answer must match a direct relabelling of the sets. */
export function validate(input, res) {
  const want = expectedAnswers(input);
  const got = res.answers ?? [];
  for (let i = 0; i < want.length; i++) if (got[i] !== want[i]) return `row ${i + 1} (${input.rows[i].op}): answered "${got[i]}" but should be "${want[i]}"`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong answer' } : { ok: true, text: 'All answers right' };
}

export function resultsNote(input) {
  const n = sizeOf(input);
  return `${n} elements, ${input.rows.length} operations. Array accesses count reads and writes of id[] or parent[], as in Sedgewick and Wayne's cost model; lg n ≈ ${n > 1 ? Math.log2(n).toFixed(1) : 0}.`;
}
