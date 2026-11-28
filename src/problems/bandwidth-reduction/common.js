// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the bandwidth reduction page: the graph as neighbour
// sets, the bandwidth and fill-in of an ordering, and the reordered matrix
// drawn as a table.

/** Neighbour sets of the undirected graph (self-loops and repeats ignored). */
export function neighbours(g) {
  const adj = g.nodes.map(() => new Set());
  for (const { u, v } of g.edges) {
    if (u === v || adj[u] === undefined || adj[v] === undefined) continue;
    adj[u].add(v);
    adj[v].add(u);
  }
  return adj;
}

/** position[v] for an order (list of vertices). */
export const positions = (order) => {
  const pos = [];
  order.forEach((v, i) => (pos[v] = i));
  return pos;
};

/** Largest |pos(u) − pos(v)| over edges: the bandwidth of the reordered matrix. */
export function bandwidth(adj, order) {
  const pos = positions(order);
  let b = 0;
  adj.forEach((ns, u) => ns.forEach((v) => (b = Math.max(b, Math.abs(pos[u] - pos[v])))));
  return b;
}

/**
 * Fill-in: entries that are zero in the reordered matrix but become non-zero
 * when Gaussian elimination is run in this order. Eliminating a vertex joins
 * all its later neighbours to each other.
 */
export function fillIn(adj, order) {
  const later = adj.map((s) => new Set(s));
  let fill = 0;
  for (const v of order) {
    const ns = [...later[v]];
    for (let i = 0; i < ns.length; i++)
      for (let j = i + 1; j < ns.length; j++)
        if (!later[ns[i]].has(ns[j])) {
          later[ns[i]].add(ns[j]);
          later[ns[j]].add(ns[i]);
          fill++;
        }
    for (const w of ns) later[w].delete(v);
  }
  return fill;
}

/**
 * The adjacency matrix with rows and columns in the given (possibly partial)
 * order, as a step table. Non-zeros are ×, the diagonal •; entries at the
 * full bandwidth distance are marked.
 */
export function matrixTable(g, adj, order, title = 'Matrix in the new order') {
  const lab = (v) => g.nodes[v].label ?? String(v);
  let b = 0;
  order.forEach((u, r) => order.forEach((v, c) => adj[u].has(v) && (b = Math.max(b, Math.abs(r - c)))));
  const marks = {};
  const cells = order.map((u, r) =>
    order.map((v, c) => {
      if (u === v) return '•';
      if (!adj[u].has(v)) return '';
      marks[`${r},${c}`] = Math.abs(r - c) === b && b > 0 ? 'hot' : 'accent';
      return '×';
    }),
  );
  return { title, rows: order.map(lab), cols: order.map(lab), cells, marks };
}

export function result(g, adj, order, extra, trace) {
  return {
    order,
    bandwidth: bandwidth(adj, order),
    summary: { Bandwidth: bandwidth(adj, order), 'Fill-in': fillIn(adj, order), ...extra },
    trace,
  };
}
