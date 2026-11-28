// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { neighbours, components, label, edgeText } from './common.js';
import { maxFlow } from './unit-flow.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'flow-edge', name: 'Edge connectivity by maximum flow' };

export const pseudocode = [
  'if the graph is not connected: the edge connectivity is 0',
  'give every edge capacity 1 in both directions; fix any vertex u',
  'for every other vertex v:',
  '    k ← maximum flow from u to v (the most edge-disjoint u–v paths)',
  '    remember the smallest k and its minimum cut',
  'return the smallest k: removing its cut edges disconnects the graph',
];

/**
 * By Menger's theorem the fewest edges separating u from v equals the most
 * edge-disjoint u–v paths, a maximum flow with unit capacities. Any cut
 * separates the fixed u from some v, so V − 1 flows are enough.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const adj = neighbours(graph);
  const count = { edges: 0 };
  if (n < 2) {
    trace.push({ line: 1, note: 'Fewer than two vertices: there is nothing to separate.' });
    return { edgeConnectivity: 0, minEdgeCut: [], summary: { 'Edge connectivity': 0, 'Flow runs': 0, 'Edges examined': 0 }, trace: trace.finish({ line: 6, note: 'Edge connectivity 0.' }) };
  }
  if (components(adj, new Set(), new Set(), count) > 1) {
    trace.push({ line: 1, note: 'The graph is already in more than one piece.' });
    return { edgeConnectivity: 0, minEdgeCut: [], summary: { 'Edge connectivity': 0, 'Flow runs': 0, 'Edges examined': count.edges }, trace: trace.finish({ line: 6, note: 'Edge connectivity 0: no edges need removing.' }) };
  }
  const unit = { nodes: graph.nodes, edges: graph.edges.filter((e) => e.u !== e.v).map((e) => ({ u: e.u, v: e.v, w: 1 })), directed: false };
  const ids = graph.edges.map((e, i) => (e.u !== e.v ? i : -1)).filter((i) => i >= 0);
  const u = 0;
  let best = Infinity;
  let bestCut = [];
  let scanned = count.edges;
  trace.push({ line: 2, current: u, note: `Every edge gets capacity 1. Fix ${label(graph, u)} as one end.` });
  for (let v = 1; v < n; v++) {
    const res = maxFlow(unit, u, v, best);
    scanned += res.scanned;
    const S = new Set(res.side);
    let note = `${res.value} edge-disjoint paths from ${label(graph, u)} to ${label(graph, v)}`;
    const improved = res.value < best;
    if (improved) {
      best = res.value;
      bestCut = unit.edges.map((e, k) => (S.has(e.u) !== S.has(e.v) ? ids[k] : -1)).filter((i) => i >= 0);
      note += `: the smallest so far. Cutting ${bestCut.map((i) => edgeText(graph, i)).join(', ')} separates them.`;
    } else note += ' (or more): not smaller than the best, so the search stopped there.';
    trace.push({
      line: improved ? 5 : 4,
      current: v,
      nodeClass: Object.fromEntries(res.side.map((x) => [x, 'good'])),
      edgeClass: Object.fromEntries(bestCut.map((i) => [i, 'bad'])),
      vars: { v: label(graph, v), flow: res.value, best },
      note,
    });
  }
  return {
    edgeConnectivity: best,
    minEdgeCut: bestCut,
    summary: { 'Edge connectivity': best, 'Flow runs': n - 1, 'Edges examined': scanned },
    trace: trace.finish({ line: 6, edgeClass: Object.fromEntries(bestCut.map((i) => [i, 'bad'])), note: `Edge connectivity ${best}: removing the ${best} red edge${best === 1 ? '' : 's'} disconnects the graph, and no fewer will do.` }),
  };
}
