// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'binary-counting', name: 'Binary counting' };

export const pseudocode = [
  'for m ← 0 to 2ⁿ − 1:',
  '    subset ← { j + 1 : bit j of m is 1 }',
  '    output subset',
];

/** Count from 0 to 2ⁿ − 1; the bits of each number say which items are in. */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  const total = 2 ** n;
  for (let m = 0; m < total; m++) {
    const flipped = [];
    for (let j = 0; j < n; j++) {
      const want = ((m >> j) & 1) === 1;
      if (g.inSet[j] !== want) {
        g.toggle(j);
        flipped.push(j);
      }
    }
    g.output();
    const bits = n ? m.toString(2).padStart(n, '0') : '';
    g.step({ line: 3, hot: flipped, vars: { m, bits }, note: m === 0 ? 'm = 0: the empty set.' : `m = ${m} (binary ${bits}): ${flipped.length} item${flipped.length === 1 ? '' : 's'} changed from the last subset.` });
  }
  return g.result(1, `All ${total} subsets, one for each number from 0 to ${total - 1}.`);
}
