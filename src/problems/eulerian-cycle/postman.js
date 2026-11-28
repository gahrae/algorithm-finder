// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { degreeLabels, degrees, edgesConnected, label, oddClasses, totalWeight, walkLabels } from './common.js';
import { circuit } from './hierholzer.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'postman',
  name: 'Chinese postman tour (odd-vertex pairing)',
  weights: 'non-negative',
};

export const pseudocode = [
  'find the vertices of odd degree',
  'find shortest paths between every pair of odd vertices',
  'pair up the odd vertices so the paths between partners weigh least in total',
  'add a second copy of every edge on those paths',
  'now every degree is even: find an Eulerian cycle (Hierholzer)',
  'return that closed walk; copied edges are walked twice',
];

const MAX_ODD = 16;

/**
 * Edmonds and Johnson's method: make every degree even as cheaply as
 * possible by repeating shortest paths between odd vertices, then walk an
 * Eulerian cycle. The pairing is found here by trying every pairing with
 * dynamic programming, O(2^k · k) for k odd vertices; a general matching
 * algorithm would make it polynomial.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const deg = degrees(graph);
  const odd = deg.map((d, v) => (d % 2 ? v : -1)).filter((v) => v >= 0);
  trace.push({ line: 1, nodeClass: oddClasses(odd), nodeLabel: degreeLabels(deg), note: odd.length ? `${odd.length} vertices have odd degree (red): ${odd.map((v) => label(graph, v)).join(', ')}.` : 'Every degree is even already.' });

  if (graph.edges.some((e) => e.w < 0)) return { error: 'The postman tour needs non-negative weights: with a negative edge, walking it back and forth forever keeps lowering the cost.' };
  if (!edgesConnected(graph)) {
    return {
      exists: false,
      kind: 'none',
      cover: 'at least once',
      walk: [],
      trail: [],
      reason: 'the edges are not all connected',
      trace: trace.finish({ line: 1, nodeClass: oddClasses(odd), nodeLabel: degreeLabels(deg), note: 'The edges are in separate pieces, so no single closed walk can cover them all.' }),
      summary: { Result: 'None exists', 'Edges walked': 0, 'Total weight': 0, 'Repeated edges': 0 },
    };
  }
  if (odd.length > MAX_ODD) return { error: `This version tries every pairing, so it stops at ${MAX_ODD} odd vertices (this graph has ${odd.length}).` };

  // All-pairs shortest paths (Floyd–Warshall), remembering the edge used to arrive.
  const dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  const nextEdge = Array.from({ length: n }, () => new Array(n).fill(-1)); // first edge on the path i → j
  const nextVertex = Array.from({ length: n }, () => new Array(n).fill(-1));
  graph.edges.forEach((e, id) => {
    if (e.u === e.v) return;
    for (const [a, b] of [[e.u, e.v], [e.v, e.u]])
      if (e.w < dist[a][b]) {
        dist[a][b] = e.w;
        nextEdge[a][b] = id;
        nextVertex[a][b] = b;
      }
  });
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (dist[i][k] + dist[k][j] < dist[i][j]) {
          dist[i][j] = dist[i][k] + dist[k][j];
          nextEdge[i][j] = nextEdge[i][k];
          nextVertex[i][j] = nextVertex[i][k];
        }
  const names = odd.map((v) => label(graph, v));
  trace.push({
    line: 2,
    nodeClass: oddClasses(odd),
    table: { title: 'Shortest distances between odd vertices', rows: names, cols: names, cells: odd.map((a) => odd.map((b) => dist[a][b])) },
    note: 'Work out how far apart the odd vertices are.',
  });

  // Cheapest perfect pairing of the odd vertices, over subsets.
  const k = odd.length;
  const full = (1 << k) - 1;
  const best = new Array(1 << k).fill(Infinity);
  const choice = new Array(1 << k).fill(-1);
  best[0] = 0;
  for (let mask = 1; mask <= full; mask++) {
    const i = 31 - Math.clz32(mask & -mask); // lowest unpaired vertex
    for (let j = i + 1; j < k; j++) {
      if (!(mask & (1 << j))) continue;
      const rest = mask & ~(1 << i) & ~(1 << j);
      const c = best[rest] + dist[odd[i]][odd[j]];
      if (c < best[mask]) {
        best[mask] = c;
        choice[mask] = j;
      }
    }
  }
  const pairs = [];
  for (let mask = full; mask; ) {
    const i = 31 - Math.clz32(mask & -mask);
    const j = choice[mask];
    pairs.push([odd[i], odd[j]]);
    mask &= ~(1 << i) & ~(1 << j);
  }
  const extra = [];
  for (const [a, b] of pairs) for (let x = a; x !== b; x = nextVertex[x][b]) extra.push(nextEdge[x][b]);
  const marks = {};
  pairs.forEach(([a, b]) => {
    const r = odd.indexOf(a);
    const c = odd.indexOf(b);
    marks[`${r},${c}`] = marks[`${c},${r}`] = 'good';
  });
  trace.push({
    line: 3,
    nodeClass: oddClasses(odd),
    table: { title: 'Chosen pairs (green)', rows: names, cols: names, cells: odd.map((a) => odd.map((b) => dist[a][b])), marks },
    list: pairs.map(([a, b]) => `${label(graph, a)}–${label(graph, b)} (${dist[a][b]})`),
    listTitle: 'Pairs',
    note: pairs.length ? `Cheapest pairing: ${pairs.map(([a, b]) => `${label(graph, a)} with ${label(graph, b)}`).join(', ')}, extra weight ${best[full]}.` : 'No odd vertices, so nothing needs to be repeated.',
  });
  const extraClass = Object.fromEntries(extra.map((id) => [id, 'hot']));
  trace.push({ line: 4, edgeClass: extraClass, edgeLabel: Object.fromEntries(extra.map((id) => [id, `${graph.edges[id].w} ×2`])), note: `Copy ${extra.length} edge${extra.length === 1 ? '' : 's'} (orange). Now every vertex has even degree.` });

  const copies = [...graph.edges.map((e, id) => ({ u: e.u, v: e.v, id })), ...extra.map((id) => ({ u: graph.edges[id].u, v: graph.edges[id].v, id }))];
  const start = deg.findIndex((d) => d > 0);
  const { walk, trail } = start >= 0 ? circuit(n, copies, start) : { walk: [], trail: [] };
  const weight = totalWeight(graph, trail);
  trace.push({ line: 5, edgeClass: { ...Object.fromEntries(trail.map((id) => [id, 'chosen'])), ...extraClass }, note: `Walk an Eulerian cycle on the doubled graph: ${trail.length} edges.` });

  return {
    exists: true,
    kind: 'tour',
    cover: 'at least once',
    walk,
    trail,
    weight,
    extraWeight: totalWeight(graph, extra),
    trace: trace.finish({ line: 6, edgeClass: { ...Object.fromEntries(trail.map((id) => [id, 'chosen'])), ...extraClass }, edgeLabel: walkLabels(trail), note: trail.length ? `Postman tour: ${walk.map((v) => label(graph, v)).join(' ')}. Total weight ${weight}, of which ${totalWeight(graph, extra)} is repeated. Labels show the walking order.` : 'No edges to walk.' }),
    summary: { Result: 'Postman tour', 'Edges walked': trail.length, 'Total weight': weight, 'Repeated edges': extra.length },
  };
}
