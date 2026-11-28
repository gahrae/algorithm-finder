// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the dictionary page: lists of operations. Each "works
// well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';
import { rowsOf } from './common.js';

/** n distinct random keys from 1..max. */
function distinct(n, seed, max = 99) {
  const r = mulberry32(seed);
  const out = new Set();
  while (out.size < n) out.add(1 + Math.floor(r() * max));
  return [...out];
}

const ins = (keys) => keys.map((k) => `insert ${k}`);
const fnd = (keys) => keys.map((k) => `find ${k}`);

export const presets = [
  {
    id: 'random',
    name: '20 random inserts, then 10 finds',
    input: () => {
      const keys = distinct(20, 5);
      return { rows: rowsOf([...ins(keys), ...fnd([keys[3], keys[17], 50, keys[9], 7, keys[0], keys[12], 88, keys[19], 31])]) };
    },
  },
  {
    id: 'sorted-inserts',
    name: 'Keys inserted in increasing order (1 to 20)',
    input: () => ({ rows: rowsOf([...ins(Array.from({ length: 20 }, (_, i) => i + 1)), ...fnd([20, 19, 1, 21])]) }),
  },
  {
    id: 'descending-inserts',
    name: 'Keys inserted in decreasing order (20 to 1)',
    input: () => ({ rows: rowsOf([...ins(Array.from({ length: 20 }, (_, i) => 20 - i)), ...fnd([1, 10, 20, 0])]) }),
  },
  {
    id: 'clustered',
    name: 'Keys that are all multiples of 64',
    input: () => {
      const keys = Array.from({ length: 16 }, (_, i) => 64 * (i + 1));
      return { rows: rowsOf([...ins(keys), ...fnd([64 * 16, 64 * 12, 64 * 17, 64])]) };
    },
  },
  {
    id: 'many-finds',
    name: '8 inserts, then 24 finds',
    input: () => {
      const keys = distinct(8, 11);
      const r = mulberry32(12);
      const q = Array.from({ length: 24 }, () => (r() < 0.7 ? keys[Math.floor(r() * keys.length)] : 1 + Math.floor(r() * 99)));
      return { rows: rowsOf([...ins(keys), ...fnd(q)]) };
    },
  },
  {
    id: 'with-deletes',
    name: 'Inserts, deletes and finds mixed',
    input: () => {
      const keys = distinct(14, 21);
      return { rows: rowsOf([...ins(keys.slice(0, 10)), `delete ${keys[2]}`, `delete ${keys[0]}`, `find ${keys[2]}`, ...ins(keys.slice(10)), `delete ${keys[5]}`, `delete 100`, ...fnd([keys[5], keys[11], keys[1], keys[9]])]) };
    },
  },
  {
    id: 'tiny',
    name: 'A handful of operations',
    input: () => ({ rows: rowsOf(['insert 30', 'insert 10', 'insert 50', 'find 10', 'find 40', 'delete 30', 'find 50']) }),
  },
];
