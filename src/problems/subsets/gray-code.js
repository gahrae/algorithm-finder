// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'gray-code', name: 'Gray code order' };

export const pseudocode = [
  'subset ← { }; output subset',
  'for m ← 1 to 2ⁿ − 1:',
  '    j ← position of the lowest 1 bit of m',
  '    add item j + 1 if it is out, remove it if it is in',
  '    output subset',
];

/**
 * Binary reflected Gray code: step m flips the bit at the position of the
 * lowest 1 in m, so each subset differs from the last by one item.
 */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  g.output();
  g.step({ line: 1, note: 'Start with the empty set.' });
  const total = 2 ** n;
  for (let m = 1; m < total; m++) {
    let j = 0;
    while (((m >> j) & 1) === 0) j++;
    const adding = !g.inSet[j];
    g.toggle(j);
    g.output();
    g.step({ line: 5, hot: [j], vars: { m, j }, note: `The lowest 1 bit of m = ${m} is bit ${j}: ${adding ? 'add' : 'remove'} item ${j + 1}.` });
  }
  return g.result(2, `All ${total} subsets, each one item away from the last.`);
}
