// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { arcs } from '../shortest-path/graph.js';
import { createTrace } from '../../lib/trace.js';
import { label, emptyReach, copyReach, countPairs, reachTable } from './common.js';

export const meta = { id: 'warshall', name: "Warshall's algorithm" };

export const pseudocode = [
  'reach[u][v] ← true for every edge u → v; every other entry false',
  'for each vertex k:',
  '    for each vertex u with reach[u][k]:',
  '        for each vertex v:',
  '            if reach[k][v]: reach[u][v] ← true',
  'return reach',
];

/**
 * Boolean Floyd–Warshall. After round k, reach[u][v] says whether a path
 * exists that passes only through the first k vertices. Rows that cannot
 * reach k are skipped, so the cell count can be below n³.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const reach = emptyReach(n);
  for (const a of arcs(graph)) reach[a.u][a.v] = true;
  const trace = createTrace(1500);
  let cells = 0;
  trace.push({ line: 1, table: reachTable(graph, reach), note: `Start with the ${graph.edges.length} edges as one-step paths.` });

  for (let k = 0; k < n; k++) {
    const rows = [];
    for (let u = 0; u < n; u++) if (reach[u][k]) rows.push(u);
    trace.push({
      line: 2,
      current: k,
      nodeClass: Object.fromEntries(rows.map((u) => [u, 'accent'])),
      table: reachTable(graph, reach, Object.fromEntries(rows.map((u) => [`${u},${k}`, 'hot']))),
      note: `Allow paths through ${label(graph, k)}. ${rows.length} vertex${rows.length === 1 ? '' : 'es'} can reach it.`,
    });
    for (const u of rows) {
      const marks = {};
      let added = 0;
      for (let v = 0; v < n; v++) {
        cells++;
        if (reach[k][v] && !reach[u][v]) {
          reach[u][v] = true;
          marks[`${u},${v}`] = 'good';
          added++;
        }
      }
      if (added) {
        const nodeClass = { [u]: 'accent' };
        for (const key of Object.keys(marks)) nodeClass[Number(key.split(',')[1])] = 'good';
        trace.push({
          line: 5,
          current: k,
          nodeClass,
          table: reachTable(graph, copyReach(reach), marks),
          note: `${label(graph, u)} reaches ${label(graph, k)}, so it also reaches everything ${label(graph, k)} reaches: ${added} new.`,
        });
      }
    }
  }

  const pairs = countPairs(reach);
  return {
    reach,
    summary: { 'Reachable pairs': pairs, 'Cell updates': cells },
    stats: { cells },
    trace: trace.finish({ line: 6, table: reachTable(graph, reach), note: `Done: ${pairs} ordered pairs (u, v) with u ≠ v and a path from u to v. ${cells} cell updates.` }),
  };
}
