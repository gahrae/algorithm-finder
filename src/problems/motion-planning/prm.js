// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { mulberry32 } from '../../lib/rng.js';
import { readWorld, segmentFree, dist, dijkstra, walkBack, obstacleShapes, pathShape, trivial, pathLength, round1, insideAny, W, H } from './world.js';

export const meta = { id: 'prm', name: 'Probabilistic roadmap (PRM)', exact: false, samples: 100, k: 10, seed: 1 };

export const pseudocode = [
  'repeat until N free samples are kept:',
  '    q ← a random point; if q is inside an obstacle: throw it away',
  '    add q to the roadmap',
  'add start and goal to the roadmap',
  'for each roadmap node q, for each of its K nearest nodes r:',
  '    if the segment q–r does not enter any obstacle: add edge q–r',
  'run Dijkstra from start on the roadmap',
  'return the path to goal (or "not found")',
];

/**
 * Sample N random free points (seeded, so the run repeats exactly), join each
 * to its K nearest neighbours when the straight line between them is free,
 * then search the roadmap with Dijkstra.
 */
export function solve(points, { samples = meta.samples, k = meta.k, seed = meta.seed } = {}) {
  const trace = createTrace(1500);
  const world = readWorld(points);
  const shapes = obstacleShapes(world.obstacles);
  const done = trivial(world, trace, 8, { 'Roadmap nodes': 0, 'Collision checks': 0, 'Nodes expanded': 0 });
  if (done) return done;
  const { start, goal, obstacles } = world;
  const rand = mulberry32(seed);
  let checks = 0;

  // Node 0 is the start and node 1 the goal, so the drawing and search agree.
  const nodes = [start, goal];
  let rejected = 0;
  const dot = (p, cls = 'muted') => ({ type: 'circle', x: p.x, y: p.y, r: 2.5, cls });
  while (nodes.length < samples + 2 && rejected < 20 * samples) {
    const q = { x: Math.round(rand() * W), y: Math.round(rand() * H) };
    checks++;
    if (insideAny(q, obstacles)) {
      rejected++;
      trace.push({ line: 2, shapes: [...shapes, ...nodes.slice(2).map((p) => dot(p)), dot(q, 'bad')], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { kept: nodes.length - 2, rejected }, note: `(${q.x}, ${q.y}) is inside an obstacle: throw it away.` });
      continue;
    }
    nodes.push(q);
    if (nodes.length % 10 === 2) trace.push({ line: 3, shapes: [...shapes, ...nodes.slice(2).map((p) => dot(p))], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { kept: nodes.length - 2, rejected }, note: `${nodes.length - 2} free samples kept so far.` });
  }
  const sampleDots = nodes.slice(2).map((p) => dot(p));
  trace.push({ line: 4, shapes: [...shapes, ...sampleDots], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, note: `Add the start and the goal: ${nodes.length} roadmap nodes.` });

  const n = nodes.length;
  const adj = nodes.map(() => []);
  const linked = new Set();
  const edgeShapes = [];
  for (let i = 0; i < n; i++) {
    const near = [];
    for (let j = 0; j < n; j++) if (j !== i) near.push(j);
    near.sort((a, b) => dist(nodes[i], nodes[a]) - dist(nodes[i], nodes[b]));
    let added = 0;
    for (const j of near.slice(0, k)) {
      const key = i < j ? `${i},${j}` : `${j},${i}`;
      if (linked.has(key)) continue;
      linked.add(key);
      checks++;
      if (segmentFree(nodes[i], nodes[j], obstacles)) {
        const w = dist(nodes[i], nodes[j]);
        adj[i].push({ v: j, w });
        adj[j].push({ v: i, w });
        edgeShapes.push({ type: 'line', x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y, cls: 'muted' });
        added++;
      }
    }
    trace.push({ line: 6, shapes: [...shapes, ...edgeShapes, ...sampleDots, dot(nodes[i], 'hot')], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { node: i, 'new edges': added, edges: edgeShapes.length }, note: `Try the ${Math.min(k, n - 1)} nearest nodes to ${i < 2 ? (i ? 'the goal' : 'the start') : 'this sample'}: ${added} new edges.` });
  }
  const roadmap = [...shapes, ...edgeShapes, ...sampleDots];

  const { prev, settled } = dijkstra(adj, 0, 1, (u, d, pr) => {
    trace.push({ line: 7, shapes: [...roadmap, ...pathShape(walkBack(pr, 0, u).map((v) => nodes[v]), 'hot')], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { distance: round1(d) }, note: `Settle a roadmap node at distance ${round1(d)}.` });
  });
  const idx = walkBack(prev, 0, 1);
  const found = idx.length > 0;
  const path = idx.map((v) => nodes[v]);
  const length = found ? pathLength(path) : Infinity;
  const summary = { Found: found, 'Path length': found ? round1(length) : '–', 'Roadmap nodes': n, 'Collision checks': checks, 'Nodes expanded': settled };
  return {
    found,
    path,
    length,
    summary,
    trace: trace.finish({
      line: 8,
      shapes: [...shapes, ...(found ? [] : edgeShapes), ...sampleDots, ...pathShape(path)],
      hideIndexLabels: true,
      pointLabel: { 0: 'S', 1: 'G' },
      vars: { edges: edgeShapes.length, length: found ? round1(length) : '–' },
      note: found ? `Path of length ${round1(length)} through ${idx.length - 2} samples.` : 'Start and goal are not connected in this roadmap. That does not prove there is no path: more samples might find one.',
    }),
  };
}
