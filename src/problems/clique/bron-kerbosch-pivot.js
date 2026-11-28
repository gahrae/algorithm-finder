// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { bronKerbosch } from './bron-kerbosch.js';

export const meta = { id: 'bron-kerbosch-pivot', name: 'Bron–Kerbosch with pivoting', exact: true, maxN: 50 };

export const pseudocode = [
  'expand(R, P, X):     (R clique, P candidates, X tried)',
  '    if P and X are empty: R is maximal; keep it if largest',
  '    pivot u ← vertex of P ∪ X with most neighbours in P',
  '    for each v in P that is not a neighbour of u:',
  '        expand(R + v, P ∩ N(v), X ∩ N(v))',
  '        move v from P to X',
  'expand(∅, all vertices, ∅); return the largest clique kept',
];

/** Bron–Kerbosch, skipping the pivot's neighbours at each level. */
export function solve(graph) {
  return bronKerbosch(graph, true);
}
