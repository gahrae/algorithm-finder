// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { neighbours, components, label, edgeText } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'brute-force', name: 'Remove each one and check' };

export const pseudocode = [
  'c ← number of connected components of the graph',
  'for each vertex v:',
  '    count components with v removed; if more than c, v is a cut vertex',
  'for each edge e:',
  '    count components with e removed; if more than c, e is a bridge',
  'return the cut vertices and bridges',
];

/** The definition, run directly: one graph search per vertex and per edge. */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = neighbours(graph);
  const count = { edges: 0 };
  const trace = createTrace(1500);
  const base = components(adj, new Set(), new Set(), count);
  const cutVertices = [];
  const bridges = [];
  const classes = () => ({
    nodeClass: Object.fromEntries(cutVertices.map((v) => [v, 'bad'])),
    edgeClass: Object.fromEntries(bridges.map((i) => [i, 'bad'])),
  });
  trace.push({ line: 1, note: `The graph has ${base} connected component${base === 1 ? '' : 's'}.` });
  for (let v = 0; v < n; v++) {
    const c = components(adj, new Set([v]), new Set(), count);
    if (c > base) cutVertices.push(v);
    const k = classes();
    k.nodeClass[v] = c > base ? 'bad' : 'muted';
    trace.push({ line: 3, current: v, ...k, vars: { components: c }, note: `Without ${label(graph, v)} there ${c === 1 ? 'is 1 component' : `are ${c} components`}${c > base ? `, so ${label(graph, v)} is a cut vertex` : ''}.` });
  }
  graph.edges.forEach((e, i) => {
    if (e.u === e.v) return;
    const c = components(adj, new Set(), new Set([i]), count);
    if (c > base) bridges.push(i);
    trace.push({ line: 5, edge: i, ...classes(), vars: { components: c }, note: `Without ${edgeText(graph, i)}: ${c} component${c === 1 ? '' : 's'}${c > base ? ', so it is a bridge' : ''}.` });
  });
  return {
    cutVertices,
    bridges,
    summary: { 'Cut vertices': cutVertices.length, Bridges: bridges.length, 'Edges examined': count.edges },
    trace: trace.finish({ line: 6, ...classes(), note: `Done after ${n + graph.edges.length + 1} searches. Cut vertices: ${cutVertices.map((v) => label(graph, v)).join(', ') || 'none'}. Bridges: ${bridges.map((i) => edgeText(graph, i)).join(', ') || 'none'}.` }),
  };
}
