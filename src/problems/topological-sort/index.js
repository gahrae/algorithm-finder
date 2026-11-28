// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The topological sort problem's code: algorithms (display order), input
// kind, example inputs and checks.
import * as kahn from './kahn.js';
import * as dfs from './dfs.js';
import { outArcs } from './common.js';

export const algorithms = [kahn, dfs];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['kahn', 'dfs'];
export const options = {
  weighted: false,
  directed: false, // always directed: no toggle
  hint: 'Pick a mode, then click the graph. Edges point from the vertex you click first to the one you click second. #1, #2, ... show the order found so far.',
};

const node = (x, label) => ({ x, y: 200, label });
export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: true } },
  { name: 'one vertex', input: { nodes: [node(300, 'A')], edges: [], directed: true } },
  { name: 'no edges', input: { nodes: [node(200, 'A'), node(400, 'B')], edges: [], directed: true } },
  { name: 'self-loop', input: { nodes: [node(200, 'A'), node(400, 'B')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }], directed: true } },
  { name: 'parallel edges', input: { nodes: [node(200, 'A'), node(400, 'B')], edges: [{ u: 0, v: 1, w: 1 }, { u: 0, v: 1, w: 1 }], directed: true } },
  { name: 'undirected (refused)', input: { nodes: [node(200, 'A'), node(400, 'B')], edges: [{ u: 0, v: 1, w: 1 }], directed: false } },
];

/** True when the directed graph has a cycle (by repeatedly deleting sources). */
export function hasCycle(graph) {
  const n = graph.nodes.length;
  const adj = outArcs(graph);
  const indeg = new Array(n).fill(0);
  for (const e of graph.edges) indeg[e.v]++;
  const ready = [];
  for (let v = 0; v < n; v++) if (!indeg[v]) ready.push(v);
  let out = 0;
  while (ready.length) {
    out++;
    for (const a of adj[ready.pop()]) if (--indeg[a.v] === 0) ready.push(a.v);
  }
  return out < n;
}

/** Valid answer: an order with every edge pointing forwards, or proof that none exists. */
export function validate(graph, res) {
  const n = graph.nodes.length;
  if (res.cycle) {
    if (!res.cycle.length) return 'empty cycle';
    for (let i = 0; i < res.cycle.length; i++) {
      const a = res.cycle[i];
      const b = res.cycle[(i + 1) % res.cycle.length];
      if (!graph.edges.some((e) => e.u === a && e.v === b)) return `cycle uses a missing edge ${a} → ${b}`;
    }
    return null;
  }
  if (res.stuck) return hasCycle(graph) && res.stuck.length ? null : 'reported a cycle in a graph that has none';
  const order = res.order;
  if (!Array.isArray(order) || order.length !== n || new Set(order).size !== n) return 'order must list every vertex once';
  const pos = new Array(n);
  order.forEach((v, i) => (pos[v] = i));
  for (const e of graph.edges) if (!(pos[e.u] < pos[e.v])) return `edge ${e.u} → ${e.v} points backwards in the order`;
  return null;
}

export function check(graph, res) {
  if (validate(graph, res)) return { ok: false, text: 'Wrong' };
  if (res.cycle) return { ok: true, text: 'Found a cycle' };
  if (res.stuck) return { ok: true, text: 'Detected a cycle' };
  return { ok: true, text: 'Valid order' };
}

export function resultsNote(graph) {
  return `${graph.nodes.length} vertices, ${graph.edges.length} edges.${hasCycle(graph) ? ' This graph has a cycle, so no topological order exists.' : ' Many different orders can be valid; the check only asks that every edge points forwards.'}`;
}
