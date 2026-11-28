// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Eulerian cycle / Chinese postman problem's code: algorithms (display
// order), input kind, example inputs and checks.
import * as hierholzer from './hierholzer.js';
import * as fleury from './fleury.js';
import * as postman from './postman.js';
import { eulerStatus, edgesConnected, totalWeight } from './common.js';

export const algorithms = [hierholzer, fleury, postman];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['hierholzer', 'fleury'];
export const options = {
  weighted: true,
  directed: false,
  hint: "Pick a mode, then click the graph. Edges are undirected. Weights only matter for the postman tour. The first step marks odd-degree vertices in red; at the end, edge labels give the walking order.",
};

const pt = (x, y, label) => ({ x, y, label });

export const edgeCases = () => [
  { name: 'empty graph', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex, no edges', input: { nodes: [pt(300, 200, 'A')], edges: [], directed: false } },
  { name: 'one edge', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 3 }], directed: false } },
  { name: 'two parallel edges', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [{ u: 0, v: 1, w: 3 }, { u: 1, v: 0, w: 4 }], directed: false } },
  { name: 'self-loop', input: { nodes: [pt(200, 200, 'A'), pt(400, 200, 'B')], edges: [{ u: 0, v: 0, w: 2 }, { u: 0, v: 1, w: 1 }], directed: false } },
  { name: 'isolated vertex beside a triangle', input: { nodes: [pt(100, 100, 'A'), pt(300, 100, 'B'), pt(200, 300, 'C'), pt(500, 200, 'D')], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 }], directed: false } },
];

/**
 * A valid answer is a real walk. Eulerian answers use every edge exactly
 * once (closed for a cycle); a postman tour is closed and uses every edge at
 * least once. "None exists" must agree with the degree test.
 */
export function validate(g, res) {
  const m = g.edges.length;
  if (!res.exists) {
    if (res.cover === 'once' && eulerStatus(g).kind !== 'none') return 'said none exists, but the degree test passes';
    if (res.cover !== 'once' && edgesConnected(g)) return 'said no tour exists, but the edges are connected';
    return null;
  }
  const { walk, trail } = res;
  if (!m) return trail.length ? 'walked edges in a graph with none' : null;
  if (walk.length !== trail.length + 1) return 'walk and edge list lengths do not match';
  for (let i = 0; i < trail.length; i++) {
    const e = g.edges[trail[i]];
    if (!e) return `edge ${trail[i]} does not exist`;
    const a = walk[i];
    const b = walk[i + 1];
    if (!((e.u === a && e.v === b) || (e.u === b && e.v === a))) return `step ${i + 1} uses an edge that does not join ${a} and ${b}`;
  }
  const count = new Array(m).fill(0);
  for (const id of trail) count[id]++;
  if (res.cover === 'once') {
    if (count.some((c) => c !== 1)) return 'some edge is not used exactly once';
    const closed = walk[0] === walk[walk.length - 1];
    if (res.kind === 'cycle' && !closed) return 'an Eulerian cycle must end where it starts';
    if (res.kind !== eulerStatus(g).kind) return `reported ${res.kind}, but the degree test says ${eulerStatus(g).kind}`;
  } else {
    if (count.some((c) => c < 1)) return 'some edge is never walked';
    if (walk[0] !== walk[walk.length - 1]) return 'a postman tour must end where it starts';
    if (totalWeight(g, trail) !== res.weight) return `reported weight ${res.weight}, but the walk weighs ${totalWeight(g, trail)}`;
  }
  return null;
}

export function check(g, res) {
  const bad = validate(g, res);
  if (bad) return { ok: false, text: bad };
  if (!res.exists) return { ok: true, text: res.reason ? `Correct: ${res.reason}` : 'Correct' };
  return { ok: true, text: res.cover === 'once' ? 'Every edge once' : 'Every edge at least once' };
}

export function resultsNote(g) {
  const s = eulerStatus(g);
  const total = totalWeight(g, g.edges.map((_, i) => i));
  return `${g.nodes.length} vertices, ${g.edges.length} edges, total weight ${total}. Degree test: ${s.reason}${s.kind === 'none' ? '.' : `, so an Eulerian ${s.kind} exists.`}`;
}
