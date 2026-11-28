// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Residual-graph helpers shared by the maximum-flow algorithms.
// A graph is { nodes, edges: [{ u, v, w }], directed, s, t }; w is the capacity.
// Every edge becomes a pair of arcs that are each other's reverse. For a
// directed edge the reverse arc starts with capacity 0; for an undirected edge
// both arcs start with the full capacity, so flow can go either way.

export function residual(graph) {
  const n = graph.nodes.length;
  const adj = Array.from({ length: n }, () => []);
  const arcs = [];
  graph.edges.forEach((e, id) => {
    const cap = Math.max(0, e.w);
    const a = { from: e.u, to: e.v, cap, flow: 0, edge: id, forward: true };
    const b = { from: e.v, to: e.u, cap: graph.directed ? 0 : cap, flow: 0, edge: id, forward: false };
    a.rev = b;
    b.rev = a;
    arcs.push(a, b);
    adj[e.u].push(a);
    adj[e.v].push(b);
  });
  return { n, adj, arcs };
}

/** Room left on an arc. */
export const room = (a) => a.cap - a.flow;

/** Push x units along an arc (and take x back from its reverse). */
export function push(a, x) {
  a.flow += x;
  a.rev.flow -= x;
}

/** Net flow on each input edge, in the edge's own direction (negative means v to u). */
export function edgeFlows(graph, R) {
  const f = new Array(graph.edges.length).fill(0);
  for (const a of R.arcs) if (a.forward) f[a.edge] = a.flow;
  return f;
}

/** Flow / capacity labels for the drawing. */
export function flowLabels(graph, R) {
  const f = edgeFlows(graph, R);
  const out = {};
  graph.edges.forEach((e, i) => {
    out[i] = `${Math.abs(f[i])}/${e.w}`;
  });
  return out;
}

/** Edges carrying flow are drawn as tree edges; full ones as path edges. */
export function flowClasses(graph, R) {
  const f = edgeFlows(graph, R);
  const out = {};
  graph.edges.forEach((e, i) => {
    if (f[i] !== 0) out[i] = Math.abs(f[i]) >= e.w ? 'good' : 'accent';
  });
  return out;
}

/** Vertices reachable from s in the residual graph: the s side of a minimum cut. */
export function sourceSide(R, s) {
  const seen = new Uint8Array(R.n);
  const stack = [s];
  seen[s] = 1;
  while (stack.length) {
    const u = stack.pop();
    for (const a of R.adj[u]) if (room(a) > 0 && !seen[a.to]) {
      seen[a.to] = 1;
      stack.push(a.to);
    }
  }
  return [...seen.keys()].filter((v) => seen[v]);
}

/** Edges leaving the s side (for undirected graphs, edges with one end on each side). */
export function cutEdges(graph, side) {
  const S = new Set(side);
  const ids = [];
  graph.edges.forEach((e, i) => {
    if (S.has(e.u) && !S.has(e.v)) ids.push(i);
    else if (!graph.directed && S.has(e.v) && !S.has(e.u)) ids.push(i);
  });
  return ids;
}

/** The final step every algorithm ends on: flows, and the minimum cut found from them. */
export function finalStep(graph, R, line, value, extra = {}) {
  const side = sourceSide(R, graph.s);
  const cut = cutEdges(graph, side);
  const nodeClass = {};
  for (const v of side) nodeClass[v] = 'good';
  const edgeClass = flowClasses(graph, R);
  for (const i of cut) edgeClass[i] = 'bad';
  const capacity = cut.reduce((t, i) => t + graph.edges[i].w, 0);
  return {
    step: {
      line,
      nodeClass,
      edgeClass,
      edgeLabel: flowLabels(graph, R),
      note: `Maximum flow ${value}. Green vertices can still be reached from ${label(graph, graph.s)} in the residual graph; the red edges leaving them form a minimum cut of capacity ${capacity}.`,
      ...extra,
    },
    side,
    cut,
  };
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

/** Vertex path of an arc list, for notes. */
export function pathText(graph, s, arcs) {
  return [s, ...arcs.map((a) => a.to)].map((v) => label(graph, v)).join(' → ');
}

/** Refuse inputs the algorithms cannot handle. */
export function refusal(graph) {
  const n = graph.nodes.length;
  if (n < 2) return 'Needs at least two vertices (a source and a target).';
  if (!Number.isInteger(graph.s) || !Number.isInteger(graph.t) || graph.s < 0 || graph.t < 0 || graph.s >= n || graph.t >= n) return 'Pick a source and a target.';
  if (graph.s === graph.t) return 'The source and the target must be different vertices.';
  if (graph.edges.some((e) => !Number.isFinite(e.w) || !Number.isInteger(e.w))) return 'Capacities must be whole numbers.';
  return null;
}
