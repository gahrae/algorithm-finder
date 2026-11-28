// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { answer, chosenClasses, label, totals } from './common.js';

export const meta = { id: 'greedy-ratio', name: 'Greedy by value per weight' };

export const pseudocode = [
  'sort the items by value ÷ weight, largest first',
  'for each item in that order:',
  '    if it still fits: put it in',
  'best single ← the most valuable item that fits on its own',
  'return the greedy set or the best single item, whichever is worth more',
];

/** Take items in order of value per unit of weight while they fit; then guard against one big item. */
export function solve({ rows = [], capacity = 0 }) {
  const trace = createTrace(1500);
  const ratio = (i) => (rows[i].weight > 0 ? rows[i].value / rows[i].weight : Infinity);
  const order = rows.map((_, i) => i).sort((a, b) => ratio(b) - ratio(a) || a - b);
  const notes = {};
  order.forEach((i, k) => (notes[i] = `${k + 1}. ratio ${fmt(ratio(i))}`));
  trace.push({ line: 1, rowNote: { ...notes }, note: `Order by value per weight: ${order.map((i) => label(rows, i)).join(', ') || 'no items'}.` });
  const chosen = [];
  let room = capacity;
  let checked = 0;
  for (const i of order) {
    checked++;
    const fits = rows[i].weight <= room;
    if (fits) {
      chosen.push(i);
      room -= rows[i].weight;
    }
    trace.push({ line: 3, rowClass: chosenClasses(rows, chosen, { [i]: fits ? 'good' : 'bad' }), rowNote: { ...notes }, vars: { room }, note: fits ? `${label(rows, i)} fits: take it. Room left: ${room}.` : `${label(rows, i)} (weight ${rows[i].weight}) does not fit in the ${room} left: skip it.` });
  }
  let single = -1;
  rows.forEach((r, i) => {
    if (r.weight <= capacity && (single < 0 || r.value > rows[single].value)) single = i;
  });
  const greedyValue = totals(rows, chosen).value;
  let final = chosen;
  if (single >= 0 && rows[single].value > greedyValue) {
    final = [single];
    trace.push({ line: 5, rowClass: chosenClasses(rows, final), rowNote: { ...notes }, note: `${label(rows, single)} alone is worth ${rows[single].value}, more than the greedy set's ${greedyValue}: return it instead.` });
  } else if (single >= 0) {
    trace.push({ line: 4, rowClass: chosenClasses(rows, chosen, { [single]: chosen.includes(single) ? 'good' : 'accent' }), rowNote: { ...notes }, note: `The best single item, ${label(rows, single)} (${rows[single].value}), is not worth more than the greedy set (${greedyValue}).` });
  }
  const res = answer(rows, final, { 'Items checked': checked }, null);
  res.trace = trace.finish({ line: 5, rowClass: chosenClasses(rows, final), rowNote: { ...notes }, vars: { value: res.value, weight: res.weight }, note: `Value ${res.value}, weight ${res.weight} of ${capacity}.` });
  return res;
}

const fmt = (x) => (x === Infinity ? '∞' : String(Math.round(x * 100) / 100));
