// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The dictionary problem's code: algorithms (display order), input kind,
// example inputs and checks. The input is a list of operations, one per row.
import * as unsortedArray from './unsorted-array.js';
import * as sortedArray from './sorted-array.js';
import * as bst from './bst.js';
import * as avl from './avl.js';
import * as hashTable from './hash-table.js';
import { parseOp, expectedAnswers, rowsOf } from './common.js';
import { createTreeRecordsView } from './tree-view.js';
import { mulberry32 } from '../../lib/rng.js';
import * as builtinMap from './builtin-map.js';

export const algorithms = [unsortedArray, sortedArray, bst, avl, hashTable, builtinMap];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['bst', 'hash-table'];

let seed = 1;
export const options = {
  columns: [{ key: 'op', label: 'Operation', type: 'text' }],
  maxRows: 60,
  hint: 'One operation per line: insert 42, find 42 or delete 42 (whole numbers). Every structure runs the same list; the chips show each answer.',
  validate: (input) => {
    const bad = input.rows.findIndex((r) => !parseOp(r.op));
    return bad >= 0 ? `Line ${bad + 1}: write insert, find or delete followed by a whole number.` : null;
  },
  generators: [
    [
      'Random',
      () => {
        const r = mulberry32(seed++ * 13);
        const ops = Array.from({ length: 24 }, (_, i) => `${i < 12 || r() < 0.5 ? 'insert' : r() < 0.7 ? 'find' : 'delete'} ${1 + Math.floor(r() * 60)}`);
        return { rows: rowsOf(ops) };
      },
    ],
    ['Sorted', () => ({ rows: rowsOf([...Array.from({ length: 16 }, (_, i) => `insert ${i + 1}`), 'find 16', 'find 8']) })],
  ],
};

export const view = createTreeRecordsView;

export const edgeCases = () => [
  { name: 'no operations', input: { rows: [] } },
  { name: 'find in an empty dictionary', input: { rows: rowsOf(['find 5']) } },
  { name: 'delete from an empty dictionary', input: { rows: rowsOf(['delete 5']) } },
  { name: 'insert twice, delete twice', input: { rows: rowsOf(['insert 3', 'insert 3', 'delete 3', 'delete 3', 'find 3']) } },
  { name: 'negative keys', input: { rows: rowsOf(['insert -4', 'insert -20', 'find -20', 'delete -4', 'find -4']) } },
  { name: 'a line that is not an operation', input: { rows: rowsOf(['hello', 'insert 1', 'find 1']) } },
];

/** Every row's answer must agree with JavaScript's Map doing the same operations. */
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
  const n = new Set(input.rows.map((r) => parseOp(r.op)).filter((o) => o?.op === 'insert').map((o) => o.key)).size;
  return `${input.rows.length} operations on up to ${n} distinct keys. Comparisons are key comparisons (for the hash table, slots looked at); moves are array writes.`;
}
