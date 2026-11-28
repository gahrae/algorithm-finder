// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, countMismatch, isIsomorphism, toOriginal, mappingStep, brokenEdges } from './iso.js';

export const meta = { id: 'brute-force', name: 'Try every mapping', exact: true, maxN: 8 };

export const pseudocode = [
  'if G and H have different numbers of vertices or edges: answer no',
  "for each of the n! ways to match G's vertices with H's:",
  "    if every pair of G's vertices is joined exactly when their images are:",
  '        answer yes, with this mapping',
  'answer no',
];

/** Check all n! bijections. O(n! · n²). */
export function solve(graph) {
  const parts = split(graph);
  if (parts.error) return { error: parts.error };
  const { g, h } = parts;
  const trace = createTrace(1500);
  const diff = countMismatch(parts);
  if (diff) return finishNo(trace, 1, `${diff}, so they cannot be isomorphic.`, 0);
  const n = g.ids.length;
  if (n > meta.maxN) return { error: `Trying all ${n}! mappings is too slow here; this page stops at ${meta.maxN} vertices per graph.` };

  const map = Array.from({ length: n }, (_, i) => i);
  let tried = 0;
  // Lexicographic order of permutations.
  for (;;) {
    tried++;
    const ok = isIsomorphism(g, h, map);
    trace.push({
      line: ok ? 4 : 3,
      ...mappingStep(graph, g, h, map),
      edgeClass: brokenEdges(graph, g, h, map),
      vars: { 'mappings tried': tried },
      note: ok ? 'Every edge of G lands on an edge of H: isomorphic.' : 'Red edges of G land on pairs that are not joined in H.',
    });
    if (ok) {
      const result = trace.finish({ line: 4, ...mappingStep(graph, g, h, map), vars: { 'mappings tried': tried }, note: `Isomorphic. Found after trying ${tried.toLocaleString()} mapping${tried === 1 ? '' : 's'}.` });
      return { isomorphic: true, mapping: toOriginal(g, h, map), summary: { Answer: 'isomorphic', 'Mappings tried': tried }, trace: result };
    }
    if (!nextPermutation(map)) break;
  }
  return finishNo(trace, 5, `None of the ${tried.toLocaleString()} mappings works: not isomorphic.`, tried);
}

function finishNo(trace, line, note, tried) {
  return { isomorphic: false, summary: { Answer: 'not isomorphic', 'Mappings tried': tried }, trace: trace.finish({ line, note }) };
}

function nextPermutation(a) {
  let i = a.length - 2;
  while (i >= 0 && a[i] >= a[i + 1]) i--;
  if (i < 0) return false;
  let j = a.length - 1;
  while (a[j] <= a[i]) j--;
  [a[i], a[j]] = [a[j], a[i]];
  for (let l = i + 1, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
  return true;
}
