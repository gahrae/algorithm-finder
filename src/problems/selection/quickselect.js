// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { quickselect, quickselectPseudocode } from './common.js';
import { mulberry32 } from '../../lib/rng.js';

export const meta = { id: 'quickselect', name: 'Quickselect (random pivot)' };

export const pseudocode = quickselectPseudocode('pick a random item of a[lo..hi] as the pivot');

/**
 * Partition around a random pivot and keep only the side that holds
 * position k − 1. The random numbers are seeded from the input, so the same
 * input always gives the same run.
 */
export function solve({ values, k }) {
  const rand = mulberry32(values.length * 7919 + k * 104729 + values.reduce((s, v, i) => s + v * (i + 1), 0));
  return quickselect(values, k, (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)), 'randomly chosen item');
}
