// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the edge colouring page. Graphs are undirected. Self-loops
// can't be properly coloured, so they are refused.

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);
export const edgeName = (graph, i) => `${label(graph, graph.edges[i].u)}–${label(graph, graph.edges[i].v)}`;

/** Edges at each vertex (edge ids). */
export function incident(graph) {
  const inc = graph.nodes.map(() => []);
  graph.edges.forEach((e, i) => {
    inc[e.u].push(i);
    if (e.v !== e.u) inc[e.v].push(i);
  });
  return inc;
}

/** Largest number of edges at one vertex: no colouring can use fewer colours. */
export function maxDegree(graph) {
  return incident(graph).reduce((m, a) => Math.max(m, a.length), 0);
}

export const hasLoop = (graph) => graph.edges.some((e) => e.u === e.v);

export function hasParallel(graph) {
  const seen = new Set();
  for (const e of graph.edges) {
    const k = e.u < e.v ? `${e.u},${e.v}` : `${e.v},${e.u}`;
    if (seen.has(k)) return true;
    seen.add(k);
  }
  return false;
}

export const countColours = (colors) => (colors.length ? Math.max(-1, ...colors) + 1 : 0);

/** Colour numbers (1, 2, ...) on coloured edges, so more than 8 colours stay readable. */
export function colourLabels(colors) {
  const out = {};
  colors.forEach((c, i) => {
    if (c >= 0) out[i] = String(c + 1);
  });
  return out;
}

export const LOOP_ERROR = 'An edge from a vertex to itself touches itself, so no colouring can be proper. Remove the loop.';
