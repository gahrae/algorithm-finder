// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { orderBy, greedy } from './common.js';

export const meta = { id: 'earliest-start', name: 'Earliest start first' };

export const pseudocode = [
  'sort the jobs by start time',
  'for each job j in that order:',
  '    if j overlaps a job already kept: skip j',
  '    else: keep j',
  'return the kept jobs',
];

/** Greedy by earliest start time: keep each job that fits around the ones already kept. */
export function solve({ rows = [] }) {
  return greedy(rows, orderBy(rows, (r) => r.start), 'earliest start time');
}
