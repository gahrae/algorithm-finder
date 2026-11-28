// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { stringsOf, reduce, overlap, layout, placeAll, plain } from './strings.js';

export const meta = { id: 'greedy-merge', name: 'Greedy merge (largest overlap first)' };

export const pseudocode = [
  'drop duplicates and strings contained in another string',
  'while more than one string is left:',
  '    find the pair (a, b) where the end of a overlaps the start of b the most',
  '    replace a and b by a merged with b, sharing the overlap',
  '    drop any string now contained in another',
  'return the one string left',
];

const chips = (cur) => cur.map((s) => ({ text: s }));

/** Repeatedly merges the two strings with the largest overlap. */
export function solve(input) {
  const original = stringsOf(input);
  const trace = createTrace(1500);
  const counter = { comparisons: 0 };
  let cur = reduce(original);
  let merges = 0;
  trace.push({ line: 1, rows: plain(cur), list: chips(cur), listTitle: 'Strings', note: original.length === cur.length ? `${cur.length} strings, none inside another.` : `${original.length - cur.length} string${original.length - cur.length === 1 ? ' is' : 's are'} inside another (or repeated) and can be dropped.` });
  while (cur.length > 1) {
    let best = { k: -1, i: 0, j: 1 };
    for (let i = 0; i < cur.length; i++)
      for (let j = 0; j < cur.length; j++) {
        if (i === j) continue;
        const k = overlap(cur[i], cur[j], counter);
        if (k > best.k) best = { k, i, j };
      }
    const { k, i, j } = best;
    const a = cur[i];
    const b = cur[j];
    const rows = [
      { label: 'a', text: a, marks: Object.fromEntries(Array.from({ length: k }, (_, t) => [a.length - k + t, 'hot'])) },
      { label: 'b', text: b, offset: a.length - k, marks: Object.fromEntries(Array.from({ length: k }, (_, t) => [t, 'hot'])) },
    ];
    trace.push({ line: 3, rows, list: chips(cur), listTitle: 'Strings', vars: { overlap: k, comparisons: counter.comparisons }, note: k ? `${a} and ${b} share ${k} character${k === 1 ? '' : 's'}, the largest overlap left.` : 'No two strings overlap: join two of them end to end.' });
    const merged = a + b.slice(k);
    merges++;
    cur = reduce([merged, ...cur.filter((_, t) => t !== i && t !== j)]);
    trace.push({ line: 4, rows: [{ label: 'merged', text: merged, marks: Object.fromEntries(Array.from({ length: k }, (_, t) => [a.length - k + t, 'good'])) }], list: chips(cur), listTitle: 'Strings', vars: { merges, comparisons: counter.comparisons }, note: `Merged into ${merged} (length ${merged.length}).` });
  }
  const superstring = cur[0] ?? '';
  return {
    superstring,
    summary: { Length: superstring.length, Merges: merges, 'Character comparisons': counter.comparisons },
    trace: trace.finish({ line: 6, rows: layout(superstring, placeAll(superstring, reduce(original))), vars: { length: superstring.length, comparisons: counter.comparisons }, note: `Superstring of length ${superstring.length}.` }),
  };
}
