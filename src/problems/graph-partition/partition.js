// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for two-way partitions: side[v] is 0 or 1 for each vertex.
import { simpleEdges } from '../vertex-cover/graph-sets.js';

/** Number of distinct edges whose ends are on different sides. */
export function cutSize(graph, side) {
  let c = 0;
  for (const e of simpleEdges(graph)) if (side[e.u] !== side[e.v]) c++;
  return c;
}

/** What a trace step needs to draw a partition: colours per vertex, cut edges in red. */
export function sideView(graph, side) {
  const edgeClass = {};
  graph.edges.forEach((e, i) => {
    if (e.u !== e.v && side[e.u] !== side[e.v]) edgeClass[i] = 'bad';
  });
  return { colors: side.map((s) => (s === 0 || s === 1 ? s : -1)), edgeClass };
}

/** Labels of the vertices on one side, for notes. */
export function sideLabels(graph, side, s) {
  const vs = side.map((x, v) => (x === s ? graph.nodes[v].label ?? String(v) : null)).filter((x) => x !== null);
  return vs.length ? vs.join(', ') : 'none';
}
