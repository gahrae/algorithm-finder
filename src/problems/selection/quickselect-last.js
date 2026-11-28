// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { quickselect, quickselectPseudocode } from './common.js';

export const meta = { id: 'quickselect-last', name: 'Quickselect (last item as pivot)' };

export const pseudocode = quickselectPseudocode('take the last item a[hi] as the pivot');

/** Quickselect with the simplest pivot rule. Fine on random input, quadratic on sorted input. */
export function solve({ values, k }) {
  return quickselect(values, k, (lo, hi) => hi, 'last item');
}
