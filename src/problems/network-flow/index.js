// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The network flow problem's code: algorithms (display order), input kind,
// example inputs and checks.
import * as fordFulkerson from './ford-fulkerson.js';
import * as edmondsKarp from './edmonds-karp.js';
import * as dinic from './dinic.js';

export const algorithms = [fordFulkerson, edmondsKarp, dinic];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['ford-fulkerson', 'edmonds-karp'];
export const options = {
  weighted: true,
  source: true,
  target: true,
  hint: "Edge weights are capacities. Pick a mode, then click the graph. In Move mode, drag vertices, or click an edge's number to change its capacity. Labels read flow/capacity; at the end, green vertices are the source side of a minimum cut and red edges cross it.",
};

const P = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'no edges', input: { nodes: [P(100, 200, 'S'), P(500, 200, 'T')], edges: [], directed: true, s: 0, t: 1 } },
  { name: 'one edge', input: { nodes: [P(100, 200, 'S'), P(500, 200, 'T')], edges: [{ u: 0, v: 1, w: 3 }], directed: true, s: 0, t: 1 } },
  { name: 'edge pointing the wrong way', input: { nodes: [P(100, 200, 'S'), P(500, 200, 'T')], edges: [{ u: 1, v: 0, w: 3 }], directed: true, s: 0, t: 1 } },
  { name: 'zero capacity', input: { nodes: [P(100, 200, 'S'), P(300, 200, 'A'), P(500, 200, 'T')], edges: [{ u: 0, v: 1, w: 0 }, { u: 1, v: 2, w: 4 }], directed: false, s: 0, t: 2 } },
  { name: 'source equals target', input: { nodes: [P(100, 200, 'S'), P(500, 200, 'T')], edges: [{ u: 0, v: 1, w: 3 }], directed: true, s: 0, t: 0 } },
  { name: 'one vertex', input: { nodes: [P(100, 200, 'S')], edges: [], directed: true, s: 0, t: 0 } },
];

/**
 * A flow is right when it respects every capacity, conserves flow at every
 * other vertex, and its value equals the capacity of the cut it reports
 * (which proves no larger flow exists).
 */
export function validate(g, res) {
  const n = g.nodes.length;
  const f = res.flows ?? [];
  if (f.length !== g.edges.length) return 'one flow value per edge expected';
  const net = new Array(n).fill(0);
  for (const [i, e] of g.edges.entries()) {
    const cap = Math.max(0, e.w);
    if (g.directed ? f[i] < 0 || f[i] > cap : Math.abs(f[i]) > cap) return `edge ${i} carries ${f[i]} but its capacity is ${e.w}`;
    net[e.u] -= f[i];
    net[e.v] += f[i];
  }
  for (let v = 0; v < n; v++) if (v !== g.s && v !== g.t && net[v] !== 0) return `flow is not conserved at ${g.nodes[v].label ?? v}`;
  if (net[g.t] !== res.value) return `reported value ${res.value} but ${net[g.t]} arrives at t`;
  const S = new Set(res.cutSide ?? []);
  if (!S.has(g.s) || S.has(g.t)) return 'the cut must put s on one side and t on the other';
  let cap = 0;
  for (const e of g.edges) {
    if (S.has(e.u) && !S.has(e.v)) cap += Math.max(0, e.w);
    else if (!g.directed && S.has(e.v) && !S.has(e.u)) cap += Math.max(0, e.w);
  }
  if (cap !== res.value) return `flow ${res.value} but the reported cut has capacity ${cap}, so it is not proven maximum`;
  return null;
}

export function check(g, res) {
  return validate(g, res) ? { ok: false, text: 'Not a valid maximum flow' } : { ok: true, text: 'Maximum (flow = cut capacity)' };
}

export function resultsNote(g) {
  const label = (v) => g.nodes[v]?.label ?? String(v);
  return `${g.nodes.length} vertices, ${g.edges.length} ${g.directed ? 'directed' : 'two-way'} edges, from ${label(g.s)} to ${label(g.t)}. "Arcs scanned" counts every look at a residual arc during the searches.`;
}
