// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { greedySet } from './greedy-min-degree.js';

export const meta = { id: 'first-fit', name: 'Any maximal set (input order)', exact: false };

export const pseudocode = [
  'S ← ∅',
  'while G has vertices:',
  '    v ← the first vertex still in G (input order)',
  '    S ← S + v; delete v and all its neighbours from G',
  'return S',
];

/**
 * The simplest way to get a maximal independent set: nothing more can be
 * added, but it may be far smaller than the largest one.
 */
export function solve(graph) {
  return greedySet(graph, false);
}
