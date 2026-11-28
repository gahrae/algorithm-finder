// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { setsOf, universeOf, nameOf, marks, chips } from './sets.js';

export const meta = { id: 'greedy', name: 'Greedy (most new elements)' };

export const pseudocode = [
  'U ← every element that appears in some set;  C ← empty',
  'while some element of U is uncovered:',
  '    S ← the set that contains the most uncovered elements',
  '    add S to C and mark its elements covered',
  'return C',
];

/** Repeatedly takes the set that covers the most elements not yet covered. */
export function solve(input) {
  const sets = setsOf(input);
  const U = universeOf(sets);
  const trace = createTrace(1500);
  const uncovered = new Set(U);
  const chosen = [];
  let checks = 0;
  trace.push({ line: 1, ...marks(), list: chips(U), listTitle: 'Uncovered', note: `${U.length} elements to cover with ${sets.length} sets.` });
  while (uncovered.size) {
    let best = -1;
    let bestGain = 0;
    const notes = {};
    sets.forEach((s, i) => {
      if (chosen.includes(i)) return;
      let gain = 0;
      for (const x of s) {
        checks++;
        if (uncovered.has(x)) gain++;
      }
      notes[i] = `${gain} new`;
      if (gain > bestGain) {
        bestGain = gain;
        best = i;
      }
    });
    trace.push({ line: 3, ...marks({ chosen, hot: best, notes }), list: chips([...uncovered]), listTitle: 'Uncovered', vars: { round: chosen.length + 1, checks }, note: `${nameOf(input, best)} covers ${bestGain} uncovered element${bestGain === 1 ? '' : 's'}, more than any other set.` });
    chosen.push(best);
    for (const x of sets[best]) uncovered.delete(x);
    trace.push({ line: 4, ...marks({ chosen }), list: chips([...uncovered]), listTitle: 'Uncovered', vars: { chosen: chosen.length, checks }, note: `${uncovered.size} element${uncovered.size === 1 ? '' : 's'} still uncovered.` });
  }
  return {
    chosen,
    summary: { 'Sets chosen': chosen.length, 'Element checks': checks },
    trace: trace.finish({ line: 5, ...marks({ chosen }), list: chosen.map((i) => ({ text: nameOf(input, i), cls: 'good' })), listTitle: 'Cover', vars: { chosen: chosen.length, checks }, note: `A cover with ${chosen.length} set${chosen.length === 1 ? '' : 's'}.` }),
  };
}
