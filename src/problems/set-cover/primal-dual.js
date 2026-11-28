// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, universeOf, nameOf, marks, chips } from './sets.js';

export const meta = { id: 'primal-dual', name: 'Primal-dual (all sets holding one element)' };

export const pseudocode = [
  'U ← every element that appears in some set;  C ← empty',
  'while some element of U is uncovered:',
  '    e ← the smallest uncovered element',
  '    add every set that contains e to C   (some set in any cover must hold e)',
  '    mark the elements of those sets covered',
  'return C',
];

/**
 * The unweighted primal-dual method: pick an uncovered element and take
 * every set that contains it. If no element is in more than f sets, the
 * cover is at most f times the smallest.
 */
export function solve(input) {
  const sets = setsOf(input);
  const U = universeOf(sets);
  const trace = createTrace(1500);
  const uncovered = new Set(U);
  const chosen = [];
  let checks = 0;
  const f = Math.max(0, ...U.map((x) => sets.filter((s) => s.includes(x)).length));
  trace.push({ line: 1, ...marks(), list: chips(U), listTitle: 'Uncovered', vars: { f }, note: `${U.length} elements; no element is in more than ${f} set${f === 1 ? '' : 's'}.` });
  while (uncovered.size) {
    const e = Math.min(...uncovered);
    trace.push({ line: 3, ...marks({ chosen }), list: [...uncovered].map((x) => ({ text: x, cls: x === e ? 'hot' : undefined })), listTitle: 'Uncovered', vars: { e, checks }, note: `Element ${e} is not covered yet. Any cover must use one of the sets that hold it.` });
    const added = [];
    sets.forEach((s, i) => {
      checks += s.length;
      if (!chosen.includes(i) && s.includes(e)) {
        chosen.push(i);
        added.push(i);
      }
    });
    for (const i of added) for (const x of sets[i]) uncovered.delete(x);
    const notes = Object.fromEntries(added.map((i) => [i, `holds ${e}`]));
    trace.push({ line: 4, ...marks({ chosen, notes }), list: chips([...uncovered]), listTitle: 'Uncovered', vars: { e, added: added.length, checks }, note: `Took ${added.map((i) => nameOf(input, i)).join(', ')}.` });
  }
  return {
    chosen,
    summary: { 'Sets chosen': chosen.length, 'Element checks': checks, 'Max frequency f': f },
    trace: trace.finish({ line: 6, ...marks({ chosen }), list: chosen.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Cover', vars: { chosen: chosen.length, f }, note: `A cover with ${chosen.length} set${chosen.length === 1 ? '' : 's'}; the guarantee is at most ${f} times the smallest.` }),
  };
}
