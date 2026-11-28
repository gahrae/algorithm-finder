// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The shortest-path problem's code: its algorithms (in display order), input
// kind, example inputs and checks. The draft page's installer adds new
// algorithms to the list below.
import * as bfs from './bfs.js';
import * as dijkstra from './dijkstra.js';
import * as aStar from './a-star.js';
import * as bellmanFord from './bellman-ford.js';
import { adjacency, pathWeight } from './graph.js';
import * as dag from './dag.js';

export const algorithms = [bfs, dijkstra, aStar, bellmanFord, dag];

export { presets } from './presets.js';
export { resultsTable } from './results.js';
export { codeTemplate, codeNotes } from './template.js';

export const kind = 'graph';
export const defaults = ['dijkstra', 'a-star'];
export const options = {
  weighted: true,
  source: true,
  target: true,
  hint: "Pick a mode, then click the graph. In Move mode, drag vertices, or click an edge's weight to type a new one. After adding an edge, type its weight. Numbers under vertices are current distances.",
};

/** Structural check of one answer: null if the path is real and its weight is reported correctly. */
export function validate(g, res) {
  const path = res.path ?? [];
  if (!path.length) return null;
  if (path[0] !== g.s || path[path.length - 1] !== g.t) return 'path must start at s and end at t';
  const adj = adjacency(g);
  for (let i = 1; i < path.length; i++) if (!adj[path[i - 1]].some((a) => a.v === path[i])) return `path uses a missing edge ${path[i - 1]} → ${path[i]}`;
  if (pathWeight(g, path) !== res.distance && res.hops === undefined) return `distance ${res.distance} but the path weighs ${pathWeight(g, path)}`;
  return null;
}

/** Distance against Bellman–Ford. */
export function compare(g, res) {
  const ref = bellmanFord.solve(g, g.s, g.t);
  if (ref.negativeCycle) return { status: 'info', detail: `negative cycle in this graph; returned ${res.distance}` };
  if (res.distance === ref.distance) return { status: 'pass', detail: `distance ${res.distance} (matches Bellman–Ford)` };
  return { status: 'warn', detail: `distance ${res.distance}; Bellman–Ford says ${ref.distance}. Fine only if this algorithm is meant to fail here.` };
}
