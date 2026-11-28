// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { makeGen, tooBig } from './common.js';

export const meta = { id: 'sjt', name: 'Steinhaus–Johnson–Trotter (plain changes)' };

export const pseudocode = [
  'a ← 1, 2, …, n; every item except 1 points left; output a',
  'while some item points left or right:',
  '    x ← the largest item that points somewhere',
  '    swap x with its neighbour on the side it points to; output a',
  '    if x is now at an end, or the next item on that side is larger: x stops pointing',
  '    every item larger than x points toward x',
];

/**
 * Plain changes, with Shimon Even's direction marks: each step swaps two
 * neighbouring items. Arrows in the boxes show each item's direction.
 */
export function solve({ n }) {
  const bad = tooBig(n);
  if (bad) return { error: bad };
  const g = makeGen(n);
  const a = g.a;
  const dir = a.map((v) => (v === 1 ? 0 : -1)); // dir[p]: direction of the item at position p
  const label = (p) => `${dir[p] < 0 ? '←' : ''}${a[p]}${dir[p] > 0 ? '→' : ''}`;
  g.output();
  g.step({ line: 1, label, note: 'Start with 1 2 … n. Every item except 1 points left.' });
  while (true) {
    let p = -1;
    for (let q = 0; q < n; q++) if (dir[q] !== 0 && (p < 0 || a[q] > a[p])) p = q;
    if (p < 0) break;
    const x = a[p];
    const d = dir[p];
    const q = p + d;
    g.swap(p, q);
    [dir[p], dir[q]] = [dir[q], dir[p]];
    const next = q + d;
    if (next < 0 || next >= n || a[next] > x) dir[q] = 0;
    for (let r = 0; r < n; r++) if (a[r] > x) dir[r] = r < q ? 1 : -1;
    g.output();
    g.step({ line: 4, hot: [p, q], label, note: `${x} is the largest item with a direction: it swaps with its neighbour ${a[p]}.` });
  }
  return g.result(2, 'No item has a direction left: done. Every step swapped two neighbours.');
}
