// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, countMismatch, refine, classCounts, countsTable, mappingStep } from './iso.js';
import { backtrack, MAX_STEPS } from './search.js';

export const meta = { id: 'refined-backtracking', name: 'Colour refinement, then backtracking', exact: true };

export const pseudocode = [
  'if G and H have different numbers of vertices or edges: answer no',
  'run colour refinement on G and H together',
  'if some colour has a different count in G than in H: answer no',
  "order G's vertices, rarest colour first",
  'extend(i): map the i-th vertex a to some unused x in H with the same colour',
  "    if a's links to already-mapped vertices match x's links to their images:",
  '        keep it and extend(i + 1); if that fails, undo and try the next x',
  '    else: try the next x',
  'answer yes with the mapping if extend(0) succeeds, otherwise no',
];

/** Backtracking where each vertex may only map to a vertex of the same refined colour. */
export function solve(graph) {
  const parts = split(graph);
  if (parts.error) return { error: parts.error };
  const { g, h } = parts;
  const trace = createTrace(1500);
  const diff = countMismatch(parts);
  if (diff) return { isomorphic: false, summary: { Answer: 'not isomorphic', 'Search steps': 0 }, trace: trace.finish({ line: 1, note: `${diff}, so they cannot be isomorphic.` }) };
  const { colour, classes, rounds } = refine(graph, g, h);
  const rows = classCounts(colour, g, h, classes);
  const show = { colors: colour.map((c) => c % 8), nodeLabel: Object.fromEntries(colour.map((c, v) => [v, String(c + 1)])), table: countsTable(rows) };
  trace.push({ line: 2, ...show, vars: { rounds, colours: classes }, note: `Colour refinement settles after ${rounds} round${rounds === 1 ? '' : 's'} with ${classes} colour${classes === 1 ? '' : 's'}.` });
  if (rows.some(([a, b]) => a !== b)) {
    return { isomorphic: false, summary: { Answer: 'not isomorphic', 'Search steps': 0 }, trace: trace.finish({ line: 3, ...show, note: 'Colour counts differ: not isomorphic, no search needed.' }) };
  }
  const n = g.ids.length;
  const cg = g.ids.map((v) => colour[v]);
  const ch = h.ids.map((v) => colour[v]);
  const order = Array.from({ length: n }, (_, a) => a).sort((a, b) => rows[cg[a]][0] - rows[cg[b]][0] || cg[a] - cg[b] || a - b);
  const r = backtrack(graph, g, h, order, (a, x) => cg[a] === ch[x], trace, { fit: 7, reject: 8 });
  if (r.stopped) return { error: `Stopped after ${MAX_STEPS.toLocaleString()} search steps without an answer.` };
  const summary = { Answer: r.found ? 'isomorphic' : 'not isomorphic', 'Search steps': r.steps };
  if (!r.found) return { isomorphic: false, summary, trace: trace.finish({ line: 9, ...show, note: `Every branch failed after ${r.steps.toLocaleString()} search steps: not isomorphic.` }) };
  return { isomorphic: true, mapping: r.mapping, summary, trace: trace.finish({ line: 9, ...mappingStep(graph, g, h, r.map), note: `Isomorphic, found after ${r.steps.toLocaleString()} search steps.` }) };
}
