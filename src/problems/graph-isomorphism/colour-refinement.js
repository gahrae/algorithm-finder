// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, countMismatch, refine, classCounts, countsTable, isIsomorphism, toOriginal, mappingStep } from './iso.js';

export const meta = { id: 'colour-refinement', name: 'Colour refinement (1-WL)', exact: false };

export const pseudocode = [
  'if G and H have different numbers of vertices or edges: answer no',
  'give every vertex of G and H the same colour',
  'repeat:',
  "    new colour of v ← (colour of v, the multiset of its neighbours' colours)",
  'until the number of colours stops growing',
  'if some colour has a different count in G than in H: answer no (proved)',
  'if every colour has exactly one vertex in each graph: answer yes (proved)',
  `otherwise: answer "can't tell"`,
];

/**
 * One-dimensional Weisfeiler–Leman: a fast test that can prove two graphs
 * are different, but on its own cannot always tell them apart.
 */
export function solve(graph) {
  const parts = split(graph);
  if (parts.error) return { error: parts.error };
  const { g, h } = parts;
  const trace = createTrace(1500);
  const diff = countMismatch(parts);
  if (diff) return { isomorphic: false, summary: { Answer: 'not isomorphic', Rounds: 0 }, trace: trace.finish({ line: 1, note: `${diff}, so they cannot be isomorphic.` }) };
  const { colour, rounds, classes } = refine(graph, g, h, (col, round, k) =>
    trace.push({
      line: round === 0 ? 2 : 4,
      colors: col.map((c) => c % 8),
      nodeLabel: Object.fromEntries(col.map((c, v) => [v, String(c + 1)])),
      vars: { round, colours: k },
      note: round === 0 ? 'Start with one colour for everything.' : `Round ${round}: vertices split by the colours of their neighbours. ${k} colour${k === 1 ? '' : 's'} now.`,
    }),
  );
  const rows = classCounts(colour, g, h, classes);
  const show = { colors: colour.map((c) => c % 8), nodeLabel: Object.fromEntries(colour.map((c, v) => [v, String(c + 1)])), table: countsTable(rows) };
  const base = { Rounds: rounds, Colours: classes };
  if (rows.some(([a, b]) => a !== b)) {
    return { isomorphic: false, summary: { Answer: 'not isomorphic', ...base }, trace: trace.finish({ line: 6, ...show, note: 'Some colour appears a different number of times in G and in H: not isomorphic.' }) };
  }
  if (rows.every(([a, b]) => a === 1 && b === 1)) {
    const map = g.ids.map((v) => h.ids.findIndex((w) => colour[w] === colour[v]));
    if (isIsomorphism(g, h, map)) {
      return { isomorphic: true, mapping: toOriginal(g, h, map), summary: { Answer: 'isomorphic', ...base }, trace: trace.finish({ line: 7, ...mappingStep(graph, g, h, map), table: show.table, note: 'Every colour picks out one vertex in each graph, and matching them up works: isomorphic.' }) };
    }
  }
  return { isomorphic: null, summary: { Answer: "can't tell", ...base }, trace: trace.finish({ line: 8, ...show, note: "The colour counts match, but that does not prove the graphs are the same. Colour refinement can't tell here." }) };
}
