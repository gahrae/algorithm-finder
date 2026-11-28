// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the vertex colouring page. Graphs are treated as undirected and
// simple: parallel edges count once and self-loops are ignored.

/** Neighbour sets, one per vertex. */
export function neighbours(graph) {
  const nb = graph.nodes.map(() => new Set());
  for (const e of graph.edges) {
    if (e.u === e.v) continue;
    nb[e.u].add(e.v);
    nb[e.v].add(e.u);
  }
  return nb;
}

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);

/** Largest degree, ignoring parallel edges and loops. */
export function maxDegree(graph) {
  return neighbours(graph).reduce((m, s) => Math.max(m, s.size), 0);
}

/** Smallest colour not used by any coloured neighbour of v. */
export function firstFree(nb, colors, v) {
  const used = new Set();
  for (const w of nb[v]) if (colors[w] >= 0) used.add(colors[w]);
  let c = 0;
  while (used.has(c)) c++;
  return c;
}

/** Number labels under coloured vertices (colour 1, 2, ...), so more than 8 colours stay readable. */
export function colourLabels(colors) {
  const out = {};
  colors.forEach((c, v) => {
    if (c >= 0) out[v] = String(c + 1);
  });
  return out;
}

export const countColours = (colors) => (colors.length ? Math.max(-1, ...colors) + 1 : 0);

/** Colour vertices greedily in the given order, recording a trace. */
export function greedyInOrder(graph, order, trace, { line = 3, why = () => '' } = {}) {
  const nb = neighbours(graph);
  const colors = new Array(graph.nodes.length).fill(-1);
  let checks = 0;
  order.forEach((v, i) => {
    checks += nb[v].size;
    const c = firstFree(nb, colors, v);
    const fresh = c === countColours(colors);
    colors[v] = c;
    trace.push({
      line,
      current: v,
      colors: [...colors],
      nodeLabel: colourLabels(colors),
      order: order.slice(0, i + 1),
      vars: { colours: countColours(colors) },
      note: `${label(graph, v)}${why(v)}: colour ${c + 1}${fresh ? ', a new colour' : ' is the first one no neighbour uses'}.`,
    });
  });
  return { colors, checks };
}
