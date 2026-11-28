// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The priority queue problem's code: algorithms (display order), input kind,
// example inputs and checks. The input is a list of operations, one per row.
import * as unsortedArray from './unsorted-array.js';
import * as sortedArray from './sorted-array.js';
import * as binaryHeap from './binary-heap.js';
import { parseOp, expectedAnswers, rowsOf } from './common.js';
import { createTreeRecordsView } from '../dictionaries/tree-view.js';
import { mulberry32 } from '../../lib/rng.js';

export const algorithms = [unsortedArray, sortedArray, binaryHeap];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['sorted-array', 'binary-heap'];

let seed = 1;
export const options = {
  columns: [{ key: 'op', label: 'Operation', type: 'text' }],
  maxRows: 60,
  hint: 'One operation per line: insert 42 (a whole number) or pop (remove and return the smallest key). Every structure runs the same list.',
  validate: (input) => {
    const bad = input.rows.findIndex((r) => !parseOp(r.op));
    return bad >= 0 ? `Line ${bad + 1}: write insert followed by a whole number, or pop.` : null;
  },
  generators: [
    [
      'Random',
      () => {
        const r = mulberry32(seed++ * 17);
        return { rows: rowsOf(Array.from({ length: 30 }, (_, i) => (i > 4 && r() < 0.35 ? 'pop' : `insert ${1 + Math.floor(r() * 99)}`))) };
      },
    ],
  ],
};

export const view = createTreeRecordsView;

export const edgeCases = () => [
  { name: 'no operations', input: { rows: [] } },
  { name: 'pop from an empty queue', input: { rows: rowsOf(['pop', 'insert 3', 'pop', 'pop']) } },
  { name: 'equal keys', input: { rows: rowsOf(['insert 5', 'insert 5', 'insert 5', 'pop', 'pop']) } },
  { name: 'negative keys', input: { rows: rowsOf(['insert -3', 'insert 0', 'insert -10', 'pop', 'pop']) } },
  { name: 'a line that is not an operation', input: { rows: rowsOf(['hello', 'insert 1', 'pop']) } },
];

/** Every pop must return the smallest key present at that moment. */
export function validate(input, res) {
  const want = expectedAnswers(input);
  const got = res.answers ?? [];
  for (let i = 0; i < want.length; i++) if (got[i] !== want[i]) return `row ${i + 1} (${input.rows[i].op}): answered "${got[i]}" but should be "${want[i]}"`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong answer' } : { ok: true, text: 'Every pop correct' };
}

export function resultsNote(input) {
  const ops = input.rows.map((r) => parseOp(r.op)).filter(Boolean);
  const ins = ops.filter((o) => o.op === 'insert').length;
  return `${ins} inserts and ${ops.length - ins} pops. Comparisons are key comparisons; moves are array writes.`;
}
