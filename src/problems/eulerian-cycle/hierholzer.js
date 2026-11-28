// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, degreeLabels, eulerStatus, label, noTour, oddClasses, resultName, totalWeight, walkLabels } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'hierholzer',
  name: "Hierholzer's algorithm",
  weights: 'ignored',
};

export const pseudocode = [
  'degree test: all even (cycle) or exactly two odd (trail), edges connected',
  'push the start vertex on a stack',
  'while the stack is not empty:',
  '    v ← the vertex on top of the stack',
  '    if v has an unused edge v–x: mark it used and push x',
  '    else: pop v and put it at the front of the answer',
  'return the answer (vertices in walking order)',
];

/**
 * Walk until stuck, then back up and splice in a detour from any vertex that
 * still has unused edges. The stack version does the splicing automatically.
 * O(E).
 */
export function solve(graph) {
  const trace = createTrace(1500);
  const status = eulerStatus(graph);
  trace.push({ line: 1, nodeClass: oddClasses(status.odd), nodeLabel: degreeLabels(status.deg), note: `Degree test: ${status.reason}.` });
  if (status.kind === 'none') return noTour(graph, status, trace, 1);
  if (!graph.edges.length) {
    return { exists: true, kind: 'cycle', cover: 'once', walk: [], trail: [], trace: trace.finish({ line: 7, note: 'No edges, so the empty walk is the answer.' }), summary: { Result: 'Eulerian cycle', 'Edges walked': 0, 'Total weight': 0, 'Edge looks': 0 } };
  }

  const adj = adjacency(graph);
  const ptr = new Array(graph.nodes.length).fill(0); // next adjacency entry to try at each vertex
  const used = new Uint8Array(graph.edges.length);
  const stack = [{ v: status.start, via: -1 }];
  const out = []; // built back to front
  let looks = 0;

  const classes = () => {
    const c = {};
    for (const s of stack) if (s.via >= 0) c[s.via] = 'accent';
    for (const s of out) if (s.via >= 0) c[s.via] = 'chosen';
    return c;
  };
  const snap = (extra) => ({
    edgeClass: classes(),
    list: stack.map((s) => label(graph, s.v)),
    listTitle: 'Stack (current walk)',
    output: out.length ? `Answer so far: ${out.map((s) => label(graph, s.v)).join(' ')}` : 'Answer so far: (empty)',
    ...extra,
  });
  trace.push(snap({ line: 2, current: status.start, note: `Start at ${label(graph, status.start)}${status.kind === 'trail' ? ', one of the two odd vertices' : ''}.` }));

  while (stack.length) {
    const top = stack[stack.length - 1];
    const v = top.v;
    while (ptr[v] < adj[v].length && used[adj[v][ptr[v]].id]) {
      ptr[v]++;
      looks++;
    }
    if (ptr[v] < adj[v].length) {
      const a = adj[v][ptr[v]++];
      looks++;
      used[a.id] = 1;
      stack.push({ v: a.v, via: a.id });
      trace.push(snap({ line: 5, current: a.v, edge: a.id, note: `Walk ${label(graph, v)}–${label(graph, a.v)}.` }));
    } else {
      stack.pop();
      out.push(top);
      trace.push(snap({ line: 6, current: v, note: `${label(graph, v)} has no unused edges left. Move it to the answer${stack.length ? ` and back up to ${label(graph, stack[stack.length - 1].v)}` : ''}.` }));
    }
  }

  out.reverse();
  const walk = out.map((s) => s.v);
  const trail = out.slice(1).map((s) => s.via);
  const kind = status.kind;
  // Reversed, the popped order is the walk; each vertex's 'via' is the edge from the vertex before it.
  return {
    exists: true,
    kind,
    cover: 'once',
    walk,
    trail,
    trace: trace.finish({ line: 7, edgeClass: Object.fromEntries(trail.map((id) => [id, 'chosen'])), edgeLabel: walkLabels(trail), order: [], note: `${resultName(kind)}: ${walk.map((v) => label(graph, v)).join(' ')}. Edge labels show the walking order.` }),
    summary: { Result: resultName(kind), 'Edges walked': trail.length, 'Total weight': totalWeight(graph, trail), 'Edge looks': looks },
  };
}

/**
 * Plain Hierholzer on a list of edge copies (used by the postman tour). Each
 * copy is { u, v, id } where id is the original edge. Returns { walk, trail }.
 */
export function circuit(n, copies, start) {
  const adj = Array.from({ length: n }, () => []);
  copies.forEach((c, k) => {
    adj[c.u].push({ v: c.v, k });
    adj[c.v].push({ v: c.u, k });
  });
  const ptr = new Array(n).fill(0);
  const used = new Uint8Array(copies.length);
  const stack = [{ v: start, k: -1 }];
  const out = [];
  while (stack.length) {
    const top = stack[stack.length - 1];
    while (ptr[top.v] < adj[top.v].length && used[adj[top.v][ptr[top.v]].k]) ptr[top.v]++;
    if (ptr[top.v] < adj[top.v].length) {
      const a = adj[top.v][ptr[top.v]++];
      used[a.k] = 1;
      stack.push({ v: a.v, k: a.k });
    } else out.push(stack.pop());
  }
  out.reverse();
  return { walk: out.map((s) => s.v), trail: out.slice(1).map((s) => copies[s.k].id) };
}
