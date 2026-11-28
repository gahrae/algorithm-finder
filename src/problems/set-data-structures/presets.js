// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the union-find page: a number of elements and a list of
// operations. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';
import { rowsOf } from './common.js';

function randomOps(n, count, seed, findShare) {
  const r = mulberry32(seed);
  return Array.from({ length: count }, () => `${r() < findShare ? 'find' : 'union'} ${Math.floor(r() * n)} ${Math.floor(r() * n)}`);
}

export const presets = [
  {
    id: 'small',
    name: '10 people, a few friendships',
    input: () => ({ n: 10, rows: rowsOf(['union 1 2', 'union 3 4', 'union 2 4', 'find 1 3', 'union 5 6', 'union 7 5', 'find 7 6', 'find 1 6', 'union 0 9', 'union 8 9', 'union 9 4', 'find 0 3']) }),
  },
  {
    id: 'chain',
    name: 'Joining one element to each of the others in turn',
    input: () => ({ n: 16, rows: rowsOf([...Array.from({ length: 15 }, (_, i) => `union 0 ${i + 1}`), 'find 0 15', 'find 1 14', 'find 0 7']) }),
  },
  {
    id: 'many-unions',
    name: '40 elements merged into one set',
    input: () => {
      const r = mulberry32(5);
      const order = Array.from({ length: 40 }, (_, i) => i).sort(() => r() - 0.5);
      return { n: 40, rows: rowsOf(order.slice(1).map((x, i) => `union ${x} ${order[Math.floor(r() * (i + 1))]}`)) };
    },
  },
  {
    id: 'many-finds',
    name: '8 unions, then 50 finds (12 elements)',
    input: () => ({ n: 12, rows: rowsOf([...randomOps(12, 8, 17, 0), ...randomOps(12, 50, 18, 1)]) }),
  },
  {
    id: 'deep-finds',
    name: 'Equal-sized sets merged in pairs, then 29 finds',
    input: () => {
      // Pairs, then pairs of pairs, and so on: the tallest trees weighted quick-union can make (height 5 for 32).
      const unions = [];
      for (const step of [1, 2, 4, 8, 16]) for (let i = 0; i < 32; i += 2 * step) unions.push(`union ${i} ${i + step}`);
      const r = mulberry32(4);
      const finds = Array.from({ length: 29 }, () => `find ${2 * Math.floor(r() * 16)} ${2 * Math.floor(r() * 16)}`);
      return { n: 32, rows: rowsOf([...unions, ...finds]) };
    },
  },
  {
    id: 'random',
    name: '30 elements, 50 mixed operations',
    input: () => ({ n: 30, rows: rowsOf(randomOps(30, 50, 3, 0.4)) }),
  },
];
