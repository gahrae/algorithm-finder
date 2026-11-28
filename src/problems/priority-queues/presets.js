// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the priority queue page: lists of operations. Each
// "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';
import { rowsOf } from './common.js';

const randomKeys = (n, seed, max = 99) => {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(r() * max));
};

export const presets = [
  {
    id: 'mixed',
    name: '24 inserts and 12 pops, mixed',
    input: () => {
      const keys = randomKeys(24, 3);
      const ops = [];
      keys.forEach((k, i) => {
        ops.push(`insert ${k}`);
        if (i % 2 === 1) ops.push('pop');
      });
      return { rows: rowsOf(ops) };
    },
  },
  {
    id: 'fill-then-drain',
    name: '30 inserts, then 30 pops',
    input: () => ({ rows: rowsOf([...randomKeys(30, 9).map((k) => `insert ${k}`), ...Array(30).fill('pop')]) }),
  },
  {
    id: 'mostly-inserts',
    name: '30 inserts, then 2 pops',
    input: () => ({ rows: rowsOf([...randomKeys(30, 15).map((k) => `insert ${k}`), 'pop', 'pop']) }),
  },
  {
    id: 'increasing',
    name: 'Keys inserted in increasing order, then 5 pops',
    input: () => ({ rows: rowsOf([...Array.from({ length: 20 }, (_, i) => `insert ${5 * (i + 1)}`), ...Array(5).fill('pop')]) }),
  },
  {
    id: 'decreasing',
    name: 'Keys inserted in decreasing order, then 5 pops',
    input: () => ({ rows: rowsOf([...Array.from({ length: 20 }, (_, i) => `insert ${100 - 5 * i}`), ...Array(5).fill('pop')]) }),
  },
  {
    id: 'simulation',
    name: 'Event simulation: pop the next event, schedule a later one',
    input: () => {
      // Start with 20 events, then 20 rounds of: handle the earliest event, schedule a new one after it.
      const r = mulberry32(31);
      const pending = randomKeys(20, 30, 40);
      const ops = pending.map((k) => `insert ${k}`);
      for (let round = 0; round < 20; round++) {
        pending.sort((a, b) => a - b);
        const now = pending.shift();
        ops.push('pop');
        const next = now + 1 + Math.floor(r() * 40);
        pending.push(next);
        ops.push(`insert ${next}`);
      }
      return { rows: rowsOf(ops) };
    },
  },
];
