// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';

export const meta = { id: 'hash-table', name: 'Hash table (linear probing)' };

export const pseudocode = [
  'hash(k) = k mod m   (m = table size, starting at 16)',
  'find(k): look at slot hash(k), then the next slots in turn, until k or an empty slot',
  'insert(k): if the table is half full, double m and re-place every key; then put k in the empty slot find(k) stopped at',
  'delete(k): empty k\'s slot, then take out and re-insert the keys after it up to the next empty slot',
  'return the answers',
];

const START = 16;

/** Turn the key into a slot number and look there first. O(1) expected per operation if the hash spreads the keys; O(n) if they collide. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  let m = START;
  let T = new Array(m).fill(null);
  let n = 0;
  let comparisons = 0;
  let moves = 0;
  const hash = (k) => ((k % m) + m) % m;
  const slots = (marks = {}) => ({ title: `Table of ${m} slots (hash = key mod ${m})`, cells: T, marks });
  // Probe from hash(k); every slot looked at counts as one comparison.
  const probe = (k, marks) => {
    let i = hash(k);
    for (;;) {
      comparisons++;
      if (T[i] === null) {
        marks[i] = 'muted';
        return { i, hit: false };
      }
      if (T[i] === k) {
        marks[i] = 'good';
        return { i, hit: true };
      }
      marks[i] = 'bad';
      i = (i + 1) % m;
    }
  };
  // Re-placing keys (on resize or after a delete) is counted as moves, not comparisons.
  const place = (k) => {
    let i = hash(k);
    while (T[i] !== null) i = (i + 1) % m;
    T[i] = k;
    moves++;
  };
  const resize = (size) => {
    const old = T.filter((k) => k !== null);
    m = size;
    T = new Array(m).fill(null);
    for (const k of old) place(k);
  };
  for (const o of operations(input)) {
    let marks = {};
    const before = comparisons;
    let line = 2;
    let extra = '';
    if (o.op === 'insert') {
      line = 3;
      let { i, hit } = probe(o.key, marks);
      if (!hit) {
        if (n + 1 > m / 2) {
          resize(2 * m);
          extra = ` The table was half full, so it grew to ${m} slots.`;
          marks = {};
          ({ i } = probe(o.key, marks));
        }
        T[i] = o.key;
        n++;
        moves++;
        marks[i] = 'accent';
      }
      answers[o.row] = answerFor.insert(!hit);
    } else if (o.op === 'delete') {
      line = 4;
      const { i, hit } = probe(o.key, marks);
      if (hit) {
        T[i] = null;
        n--;
        let j = (i + 1) % m;
        while (T[j] !== null) {
          const k = T[j];
          T[j] = null;
          place(k);
          j = (j + 1) % m;
        }
      }
      answers[o.row] = answerFor.delete(hit);
    } else {
      const { hit } = probe(o.key, marks);
      answers[o.row] = answerFor.find(hit);
    }
    const cmp = comparisons - before;
    trace.push(stepOf(input, answers, o.row, { line, slots: slots(marks), vars: { n, m, comparisons }, note: `${o.op} ${o.key}: hash ${hash(o.key)}, looked at ${cmp} slot${cmp === 1 ? '' : 's'}, ${answers[o.row]}.${extra}` }));
  }
  return {
    answers,
    summary: { Comparisons: comparisons, Moves: moves, 'Table size': m },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, slots: slots(), vars: { n, m, comparisons }, note: `${comparisons} slots looked at in all; ${n} keys in ${m} slots.` })),
  };
}
