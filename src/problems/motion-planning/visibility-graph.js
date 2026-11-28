// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { readWorld, segmentFree, dist, dijkstra, walkBack, obstacleShapes, pathShape, trivial, pathLength, round1 } from './world.js';

export const meta = { id: 'visibility-graph', name: 'Visibility graph + Dijkstra', exact: true };

export const pseudocode = [
  'nodes ← start, goal and every obstacle corner',
  'for each pair of nodes (p, q):',
  '    if the segment p–q does not enter any obstacle:',
  '        add edge p–q with weight |pq|',
  'run Dijkstra from start on this graph',
  'return the path to goal (or "no path")',
];

/**
 * Build the full visibility graph by testing every pair of nodes against
 * every obstacle edge (O(n³) for n corners), then search it with Dijkstra.
 * The shortest path among polygons only bends at corners, so this is exact.
 */
export function solve(points) {
  const trace = createTrace(1500);
  const world = readWorld(points);
  const shapes = obstacleShapes(world.obstacles);
  let checks = 0;
  const done = trivial(world, trace, 6, { 'Roadmap nodes': 0, 'Collision checks': 0, 'Nodes expanded': 0 });
  if (done) return done;

  // Graph nodes are input point indices: 0 (start), 1 (goal), then corners.
  const nodes = [0, 1, ...world.obstacleIdx.flat()];
  const at = (k) => points[nodes[k]];
  const adj = nodes.map(() => []);
  const edges = [];
  trace.push({ line: 1, shapes, highlight: nodes, hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, note: `${nodes.length} nodes: the start, the goal and ${nodes.length - 2} obstacle corners.` });

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      checks++;
      const free = segmentFree(at(i), at(j), world.obstacles);
      if (free) {
        const w = dist(at(i), at(j));
        adj[i].push({ v: j, w });
        adj[j].push({ v: i, w });
        edges.push([nodes[i], nodes[j]]);
      }
      trace.push({
        line: free ? 4 : 3,
        shapes,
        edges: [...edges],
        candidate: free ? null : [nodes[i], nodes[j]],
        hideIndexLabels: true,
        pointLabel: { 0: 'S', 1: 'G' },
        vars: { pairs: checks, edges: edges.length },
        note: free ? `${nodes[i]} and ${nodes[j]} can see each other: add the edge.` : `The segment ${nodes[i]}–${nodes[j]} passes through an obstacle.`,
      });
    }
  }

  const { prev, settled } = dijkstra(adj, 0, 1, (u, d, pr) => {
    const p = walkBack(pr, 0, u).map(at);
    trace.push({ line: 5, shapes: [...shapes, ...pathShape(p, 'hot')], edges, highlight: [nodes[u]], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { settled: nodes[u], distance: round1(d) }, note: `Settle node ${nodes[u]} at distance ${round1(d)}.` });
  });
  const idx = walkBack(prev, 0, 1);
  const path = idx.map(at);
  const found = idx.length > 0;
  const length = found ? pathLength(path) : Infinity;
  const summary = { Found: found, 'Path length': found ? round1(length) : '–', 'Roadmap nodes': nodes.length, 'Collision checks': checks, 'Nodes expanded': settled };
  return {
    found,
    path,
    length,
    summary,
    trace: trace.finish({
      line: 6,
      shapes: [...shapes, ...pathShape(path)],
      edges: found ? [] : edges,
      hideIndexLabels: true,
      pointLabel: { 0: 'S', 1: 'G' },
      vars: { edges: edges.length, length: found ? round1(length) : '–' },
      note: found ? `Shortest path: ${round1(length)}, bending at ${idx.length - 2} corners.` : 'The goal is not reachable: no path exists.',
    }),
  };
}
