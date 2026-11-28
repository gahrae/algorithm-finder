// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the graph isomorphism page. The playground holds one drawing:
// vertices left of the middle line (x < 300) form graph G, the rest form H.
// Edges are undirected; parallel edges count once and loops are ignored.

export const MIDDLE = 300;

export const label = (graph, v) => graph.nodes[v]?.label ?? String(v);

/**
 * Split the drawing into G and H. Returns local adjacency matrices plus the
 * original vertex ids, or { error } if an edge crosses the middle line.
 */
export function split(graph) {
  const side = graph.nodes.map((p) => (p.x < MIDDLE ? 0 : 1));
  const ids = [[], []];
  const local = graph.nodes.map((_, v) => ids[side[v]].push(v) - 1);
  const adj = ids.map((list) => list.map(() => new Array(list.length).fill(false)));
  const edgeCount = [0, 0];
  for (const e of graph.edges) {
    if (e.u === e.v) continue;
    if (side[e.u] !== side[e.v]) return { error: `Edge ${label(graph, e.u)}–${label(graph, e.v)} crosses the middle line. Each edge must stay inside G (left) or H (right).` };
    const s = side[e.u];
    const a = local[e.u];
    const b = local[e.v];
    if (!adj[s][a][b]) edgeCount[s]++;
    adj[s][a][b] = adj[s][b][a] = true;
  }
  const deg = adj.map((m) => m.map((row) => row.filter(Boolean).length));
  return { g: { ids: ids[0], adj: adj[0], deg: deg[0], m: edgeCount[0] }, h: { ids: ids[1], adj: adj[1], deg: deg[1], m: edgeCount[1] } };
}

/** Quick test every method starts with: equal vertex and edge counts. Null if they match. */
export function countMismatch({ g, h }) {
  if (g.ids.length !== h.ids.length) return `G has ${g.ids.length} vertices and H has ${h.ids.length}`;
  if (g.m !== h.m) return `G has ${g.m} edges and H has ${h.m}`;
  return null;
}

/** Is map (local G index → local H index) an isomorphism? */
export function isIsomorphism(g, h, map) {
  const n = g.ids.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (g.adj[a][b] !== h.adj[map[a]][map[b]]) return false;
  return true;
}

/** Original-id mapping { gVertex: hVertex } from a local one. */
export const toOriginal = (g, h, map) => Object.fromEntries(map.map((x, a) => [g.ids[a], h.ids[x]]).filter(([, y]) => y !== undefined));

/**
 * Drawing of a (partial) mapping: each mapped G vertex and its image share a
 * palette colour, and the image's label is written under the G vertex.
 */
export function mappingStep(graph, g, h, map) {
  const colors = graph.nodes.map(() => -1);
  const nodeLabel = {};
  map.forEach((x, a) => {
    if (x === undefined || x < 0) return;
    colors[g.ids[a]] = a % 8;
    colors[h.ids[x]] = a % 8;
    nodeLabel[g.ids[a]] = `→ ${label(graph, h.ids[x])}`;
  });
  return { colors, nodeLabel };
}

/** Edges of G whose image is not an edge of H (red in the drawing), under a full mapping. */
export function brokenEdges(graph, g, h, map) {
  const localOf = new Map(g.ids.map((v, a) => [v, a]));
  const out = {};
  graph.edges.forEach((e, i) => {
    const a = localOf.get(e.u);
    const b = localOf.get(e.v);
    if (a === undefined || b === undefined || e.u === e.v) return;
    if (map[a] >= 0 && map[b] >= 0 && !h.adj[map[a]][map[b]]) out[i] = 'bad';
  });
  return out;
}

/**
 * Colour refinement (1-dimensional Weisfeiler–Leman) on G and H together, so
 * colour numbers mean the same thing in both. Calls onRound(colours, round)
 * after each round. Returns the stable colouring, indexed by original vertex.
 */
export function refine(graph, g, h, onRound = () => {}) {
  const n = graph.nodes.length;
  const nb = graph.nodes.map(() => []);
  for (const part of [g, h]) part.adj.forEach((row, a) => row.forEach((on, b) => on && nb[part.ids[a]].push(part.ids[b])));
  let colour = new Array(n).fill(0);
  let classes = n ? 1 : 0;
  let rounds = 0;
  onRound(colour, rounds, classes);
  for (;;) {
    const sig = colour.map((c, v) => `${c}|${nb[v].map((w) => colour[w]).sort((x, y) => x - y).join(',')}`);
    const names = [...new Set(sig)].sort();
    const next = sig.map((s) => names.indexOf(s));
    rounds++;
    const grew = names.length > classes;
    colour = next;
    classes = names.length;
    onRound(colour, rounds, classes);
    if (!grew) break;
  }
  return { colour, rounds, classes };
}

/** Per colour class, how many vertices it has in G and in H. */
export function classCounts(colour, g, h, classes) {
  const rows = Array.from({ length: classes }, () => [0, 0]);
  for (const v of g.ids) rows[colour[v]][0]++;
  for (const v of h.ids) rows[colour[v]][1]++;
  return rows;
}

export function countsTable(rows) {
  return {
    title: 'Vertices of each colour',
    rows: rows.map((_, c) => `colour ${c + 1}`),
    cols: ['in G', 'in H'],
    cells: rows,
    marks: Object.fromEntries(rows.flatMap((r, c) => (r[0] !== r[1] ? [[`${c},0`, 'bad'], [`${c},1`, 'bad']] : []))),
  };
}
