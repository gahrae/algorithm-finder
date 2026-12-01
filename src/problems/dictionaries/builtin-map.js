// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';

export const meta = { id: 'builtin-map', name: 'Built-in Map', everyday: true };

export const pseudocode = [
  'const map = new Map()',
  'insert k: if (!map.has(k)) map.set(k, value)',
  'find k: map.has(k)   (map.get(k) returns the value)',
  'delete k: map.delete(k)   (true if k was there)',
  'return the answers',
];

/** JavaScript's own dictionary. Not an algorithm: the engine chooses how to store the keys. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  const map = new Map();
  const slots = (marks = {}) => ({ title: 'Keys in the Map, in insertion order', cells: map.size ? [...map.keys()] : ['(empty)'], marks });
  const at = (k) => [...map.keys()].indexOf(k);
  trace.push(stepOf(input, answers, -1, { line: 1, slots: slots(), vars: { size: 0 }, note: 'An empty Map.' }));
  for (const o of operations(input)) {
    let line;
    if (o.op === 'insert') {
      line = 2;
      const isNew = !map.has(o.key);
      if (isNew) map.set(o.key, true);
      answers[o.row] = answerFor.insert(isNew);
    } else if (o.op === 'find') {
      line = 3;
      answers[o.row] = answerFor.find(map.has(o.key));
    } else {
      line = 4;
      answers[o.row] = answerFor.delete(map.delete(o.key));
    }
    const i = at(o.key);
    trace.push(stepOf(input, answers, o.row, { line, slots: slots(i >= 0 ? { [i]: o.op === 'insert' ? 'accent' : 'good' } : {}), vars: { size: map.size }, note: `${o.op} ${o.key}: ${answers[o.row]}.` }));
  }
  return {
    answers,
    summary: { Size: map.size },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, slots: slots(), vars: { size: map.size }, note: `${map.size} key${map.size === 1 ? '' : 's'} left in the Map.` })),
  };
}
