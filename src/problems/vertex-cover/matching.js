// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { simpleEdges, labels, label, classes } from './graph-sets.js';

export const meta = { id: 'matching', name: 'Maximal matching (2-approximation)', exact: false };

export const pseudocode = [
  'C ← ∅',
  'for each edge uv, in input order:',
  '    if neither u nor v is in C:',
  '        add both u and v to C   (uv joins the matching)',
  'return C',
];

/**
 * Take both ends of any edge that is still uncovered. The edges taken share
 * no vertex (a maximal matching), and any cover needs one end of each, so the
 * result is at most twice the optimum.
 */
export function solve(graph) {
  const trace = createTrace(1500);
  const inC = new Set();
  const matched = {};
  let checked = 0;
  const view = (extra) => ({ nodeClass: classes([[...inC], 'chosen']), edgeClass: { ...matched }, vars: { '|C|': inC.size, matched: Object.keys(matched).length, checked }, ...extra });
  trace.push(view({ line: 1, note: 'Start with an empty cover.' }));
  for (const { u, v, id } of simpleEdges(graph)) {
    checked++;
    if (!inC.has(u) && !inC.has(v)) {
      inC.add(u);
      inC.add(v);
      matched[id] = 'chosen';
      trace.push(view({ line: 4, edge: id, note: `${label(graph, u)}–${label(graph, v)} is uncovered: take both ends.` }));
    } else {
      trace.push(view({ line: 3, edge: id, note: `${label(graph, u)}–${label(graph, v)} is already covered.` }));
    }
  }
  const vertices = [...inC].sort((a, b) => a - b);
  const m = Object.keys(matched).length;
  return {
    vertices,
    size: vertices.length,
    matching: Object.keys(matched).map(Number),
    summary: { Size: vertices.length, 'Matching edges': m },
    stats: { matched: m, checked },
    trace: trace.finish(view({ line: 5, note: `Cover: ${labels(graph, vertices)} (${vertices.length}). Any cover needs at least ${m}, one per matching edge.` })),
  };
}
