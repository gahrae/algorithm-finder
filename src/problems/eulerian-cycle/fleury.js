// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { adjacency, degreeLabels, eulerStatus, label, noTour, oddClasses, resultName, totalWeight, walkLabels } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'fleury',
  name: "Fleury's algorithm",
  weights: 'ignored',
};

export const pseudocode = [
  'degree test: all even (cycle) or exactly two odd (trail), edges connected',
  'start at an odd vertex if there is one, else anywhere',
  'while the current vertex v has unused edges:',
  '    for each unused edge v–x:',
  '        if it is the only unused edge at v, or removing it keeps x reachable from v:',
  '            take it: mark it used, move to x, and stop looking',
  '        else: it is a bridge, try the next edge',
  'return the walk',
];

/**
 * Never burn a bridge: take an edge whose removal would cut the remaining
 * graph only when there is no other choice. Each bridge test here is a
 * search over the unused edges, so the whole walk is O(E²).
 */
export function solve(graph) {
  const trace = createTrace(1500);
  const status = eulerStatus(graph);
  trace.push({ line: 1, nodeClass: oddClasses(status.odd), nodeLabel: degreeLabels(status.deg), note: `Degree test: ${status.reason}.` });
  if (status.kind === 'none') return noTour(graph, status, trace, 1);

  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const used = new Uint8Array(graph.edges.length);
  const left = new Array(n).fill(0); // unused edge ends at each vertex
  for (const e of graph.edges) {
    left[e.u]++;
    left[e.v]++;
  }
  let work = 0;

  /** Can we still get from a to b using unused edges? Counts every edge it looks at. */
  const reachable = (a, b) => {
    if (a === b) return true;
    const seen = new Uint8Array(n);
    const stack = [a];
    seen[a] = 1;
    while (stack.length) {
      const x = stack.pop();
      for (const e of adj[x]) {
        work++;
        if (used[e.id] || seen[e.v]) continue;
        if (e.v === b) return true;
        seen[e.v] = 1;
        stack.push(e.v);
      }
    }
    return false;
  };

  let v = status.start;
  const walk = v >= 0 ? [v] : [];
  const trail = [];
  const classes = () => Object.fromEntries(trail.map((id) => [id, 'chosen']));
  if (v >= 0) trace.push({ line: 2, current: v, edgeClass: classes(), note: `Start at ${label(graph, v)}${status.kind === 'trail' ? ', one of the two odd vertices' : ''}.` });

  while (v >= 0 && left[v] > 0) {
    const options = adj[v].filter((e) => !used[e.id]);
    let pick = null;
    for (const e of options) {
      if (options.length === 1) {
        pick = e;
        break;
      }
      used[e.id] = 1; // try removing it
      const ok = reachable(v, e.v);
      used[e.id] = 0;
      if (ok) {
        pick = e;
        break;
      }
      trace.push({ line: 7, current: v, edge: e.id, edgeClass: { ...classes(), [e.id]: 'bad' }, note: `${label(graph, v)}–${label(graph, e.v)} is a bridge: without it, ${label(graph, e.v)} could not be reached again. Try another edge.` });
    }
    used[pick.id] = 1;
    left[v]--;
    left[pick.v]--;
    trail.push(pick.id);
    walk.push(pick.v);
    trace.push({ line: 6, current: pick.v, edge: pick.id, edgeClass: classes(), note: `Take ${label(graph, v)}–${label(graph, pick.v)}${options.length === 1 ? ' (the only edge left here)' : ''}.` });
    v = pick.v;
  }

  return {
    exists: true,
    kind: status.kind,
    cover: 'once',
    walk: trail.length ? walk : [],
    trail,
    trace: trace.finish({ line: 8, edgeClass: classes(), edgeLabel: walkLabels(trail), note: trail.length ? `${resultName(status.kind)}: ${walk.map((x) => label(graph, x)).join(' ')}. Edge labels show the walking order.` : 'No edges, so the empty walk is the answer.' }),
    summary: { Result: resultName(status.kind), 'Edges walked': trail.length, 'Total weight': totalWeight(graph, trail), 'Edge looks': work },
  };
}
