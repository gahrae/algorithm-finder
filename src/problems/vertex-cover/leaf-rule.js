// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { greedy } from './greedy-degree.js';

export const meta = { id: 'leaf-rule', name: 'Leaf rule, then greedy', exact: false };

export const pseudocode = [
  'C ← ∅',
  'while some edge is left:',
  '    if some vertex x has exactly one edge left: v ← its neighbour',
  '    else: v ← the vertex touching the most remaining edges',
  '    add v to C; delete v and its edges',
  'return C',
];

/**
 * An edge whose end x has no other edge must be covered by x or its
 * neighbour, and the neighbour covers at least as much, so taking it is
 * always safe. On a tree or forest there is always such a vertex, so the
 * result is optimal; elsewhere it falls back to the largest-degree rule.
 */
export function solve(graph) {
  const res = greedy(graph, true);
  // Map the shared greedy trace onto this pseudocode: 3 → 3 or 4, 4 → 5, 5 → 6.
  for (const s of res.trace.steps) {
    if (s.line === 5) s.line = 6;
    else if (s.line === 4) s.line = 5;
    else if (s.line === 3 && !/one edge left/.test(s.note ?? '')) s.line = 4;
  }
  return res;
}
