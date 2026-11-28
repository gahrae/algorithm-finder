// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, countMismatch, mappingStep } from './iso.js';
import { backtrack, MAX_STEPS } from './search.js';

export const meta = { id: 'degree-backtracking', name: 'Backtracking with degree pruning', exact: true };

export const pseudocode = [
  'if G and H have different numbers of vertices or edges: answer no',
  "order G's vertices, highest degree first",
  'extend(i): map the i-th vertex a to some unused x in H with the same degree',
  "    if a's links to already-mapped vertices match x's links to their images:",
  '        keep it and extend(i + 1); if that fails, undo and try the next x',
  '    else: try the next x',
  'answer yes with the mapping if extend(0) succeeds, otherwise no',
];

/** Build the mapping one vertex at a time, undoing choices that break an edge. Exponential worst case. */
export function solve(graph) {
  const parts = split(graph);
  if (parts.error) return { error: parts.error };
  const { g, h } = parts;
  const trace = createTrace(1500);
  const diff = countMismatch(parts);
  if (diff) return { isomorphic: false, summary: { Answer: 'not isomorphic', 'Search steps': 0 }, trace: trace.finish({ line: 1, note: `${diff}, so they cannot be isomorphic.` }) };
  const n = g.ids.length;
  const order = Array.from({ length: n }, (_, a) => a).sort((a, b) => g.deg[b] - g.deg[a] || a - b);
  trace.push({ line: 2, nodeLabel: Object.fromEntries([...g.ids.map((v, a) => [v, `deg ${g.deg[a]}`]), ...h.ids.map((v, x) => [v, `deg ${h.deg[x]}`])]), note: 'A vertex can only map to a vertex with the same number of neighbours.' });
  const r = backtrack(graph, g, h, order, (a, x) => g.deg[a] === h.deg[x], trace, { fit: 5, reject: 6 });
  if (r.stopped) return { error: `Stopped after ${MAX_STEPS.toLocaleString()} search steps without an answer.` };
  const summary = { Answer: r.found ? 'isomorphic' : 'not isomorphic', 'Search steps': r.steps };
  if (!r.found) return { isomorphic: false, summary, trace: trace.finish({ line: 7, note: `Every branch failed after ${r.steps.toLocaleString()} search steps: not isomorphic.` }) };
  return { isomorphic: true, mapping: r.mapping, summary, trace: trace.finish({ line: 7, ...mappingStep(graph, g, h, r.map), note: `Isomorphic, found after ${r.steps.toLocaleString()} search steps.` }) };
}
